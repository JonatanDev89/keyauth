import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as bcrypt from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-key",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Rate limiting map (in-memory, resets on function cold start)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20; // requests per window
const RATE_WINDOW = 60000; // 1 minute in ms

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_WINDOW });
    return true;
  }
  
  if (entry.count >= RATE_LIMIT) {
    return false;
  }
  
  entry.count++;
  return true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const clientIp = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown";

  // Rate limiting check
  if (!checkRateLimit(clientIp)) {
    console.log(`[KeyAuth] Rate limit exceeded for IP: ${clientIp}`);
    return jsonResponse({ success: false, message: "Too many requests. Please try again later." }, 429);
  }

  try {
    const body = await req.json();
    const { type, ...params } = body;

    // API Key validation - require x-api-key header for all operations
    const apiKey = req.headers.get("x-api-key");
    if (!apiKey) {
      console.log("[KeyAuth] Missing API key");
      return jsonResponse({ success: false, message: "API key required" }, 401);
    }

    // Validate API key against applications.secret
    const { data: app, error: appError } = await supabase
      .from("applications")
      .select("id, enabled, hwid_lock")
      .eq("secret", apiKey)
      .maybeSingle();

    if (appError || !app) {
      console.log("[KeyAuth] Invalid API key");
      return jsonResponse({ success: false, message: "Invalid API key" }, 403);
    }

    if (!app.enabled) {
      console.log("[KeyAuth] Application is disabled");
      return jsonResponse({ success: false, message: "Application is disabled" }, 403);
    }

    const appId = app.id;
    const hwidLockEnabled = app.hwid_lock !== false; // Default to true

    console.log(`[KeyAuth] Action: ${type}, App: ${appId}, HWID Lock: ${hwidLockEnabled}`);

    // REGISTER - Create new user with license key
    if (type === "register") {
      const { username, password, key, hwid } = params;

      if (!username || !password || !key) {
        return jsonResponse({ success: false, message: "Missing required fields" });
      }

      // HWID is required when hwid_lock is enabled
      if (hwidLockEnabled && !hwid) {
        return jsonResponse({ success: false, message: "HWID is required" });
      }

      // Input validation
      if (username.length < 3 || username.length > 50) {
        return jsonResponse({ success: false, message: "Username must be 3-50 characters" });
      }
      if (password.length < 6 || password.length > 100) {
        return jsonResponse({ success: false, message: "Password must be 6-100 characters" });
      }

      // Check if license key exists and is valid for THIS app
      const { data: license, error: licenseError } = await supabase
        .from("licenses")
        .select("*")
        .eq("license_key", key)
        .eq("app_id", appId)
        .maybeSingle();

      // Generic license error - don't reveal specific issues
      if (licenseError || !license || !license.enabled || license.used_count >= license.max_uses) {
        console.log(`[KeyAuth] License validation failed for key: ${key}`);
        return jsonResponse({ success: false, message: "Invalid or unavailable license" });
      }

      // Check if username exists (generic error message)
      const { data: existingUser } = await supabase
        .from("app_users")
        .select("id")
        .eq("username", username)
        .eq("app_id", appId)
        .maybeSingle();

      if (existingUser) {
        console.log(`[KeyAuth] Registration failed - username taken: ${username}`);
        return jsonResponse({ success: false, message: "Registration failed" });
      }

      // Calculate expiration
      let subscriptionExpires = null;
      if (license.duration_days !== null) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + license.duration_days);
        subscriptionExpires = expiresAt.toISOString();
      }

      // Hash password with bcrypt
      const hashedPassword = await bcrypt.hash(password);

      // Create user with HWID locked
      const { error: userError } = await supabase.from("app_users").insert({
        username,
        password_hash: hashedPassword,
        hwid: hwid || null,
        app_id: appId,
        subscription_id: license.subscription_id,
        subscription_expires: subscriptionExpires,
        ip: clientIp,
      });

      if (userError) {
        console.error("[KeyAuth] User creation error:", userError);
        return jsonResponse({ success: false, message: "Registration failed" });
      }

      // Update license usage
      await supabase
        .from("licenses")
        .update({ used_count: license.used_count + 1 })
        .eq("id", license.id);

      console.log(`[KeyAuth] User registered: ${username}`);
      return jsonResponse({ 
        success: true, 
        message: "User registered successfully",
        info: {
          username,
          subscription_expires: subscriptionExpires,
          hwid: hwid || null,
        }
      });
    }

    // LOGIN - Authenticate user with HWID verification
    if (type === "login") {
      const { username, password, hwid } = params;

      if (!username || !password) {
        return jsonResponse({ success: false, message: "Missing credentials" });
      }

      // HWID is required when hwid_lock is enabled
      if (hwidLockEnabled && !hwid) {
        return jsonResponse({ success: false, message: "HWID is required" });
      }

      const { data: user, error } = await supabase
        .from("app_users")
        .select("*")
        .eq("username", username)
        .eq("app_id", appId)
        .maybeSingle();

      // Generic credential error - don't reveal if username exists
      if (error || !user) {
        console.log(`[KeyAuth] Login failed - user not found: ${username}`);
        return jsonResponse({ success: false, message: "Invalid credentials" });
      }

      // Verify password with bcrypt
      const passwordValid = await bcrypt.compare(password, user.password_hash);
      if (!passwordValid) {
        console.log(`[KeyAuth] Login failed - invalid password for: ${username}`);
        return jsonResponse({ success: false, message: "Invalid credentials" });
      }

      if (user.banned) {
        console.log(`[KeyAuth] Login blocked - user banned: ${username}`);
        return jsonResponse({ success: false, message: "Account suspended" });
      }

      // HWID Verification - strict when hwid_lock is enabled
      if (hwidLockEnabled && user.hwid && user.hwid !== hwid) {
        console.log(`[KeyAuth] HWID mismatch for: ${username}`);
        return jsonResponse({ success: false, message: "Device verification failed" });
      }

      // If user has no HWID yet, lock it on first login (when hwid_lock is enabled)
      const shouldUpdateHwid = hwidLockEnabled && !user.hwid && hwid;

      // Check subscription expiration
      if (user.subscription_expires) {
        const expires = new Date(user.subscription_expires);
        if (expires < new Date()) {
          return jsonResponse({ success: false, message: "Subscription expired" });
        }
      }

      // Update last login and HWID if needed
      await supabase
        .from("app_users")
        .update({ 
          last_login: new Date().toISOString(),
          hwid: shouldUpdateHwid ? hwid : user.hwid,
          ip: clientIp,
        })
        .eq("id", user.id);

      console.log(`[KeyAuth] Login successful: ${username}`);
      return jsonResponse({
        success: true,
        message: "Login successful",
        info: {
          username: user.username,
          subscription_expires: user.subscription_expires,
          hwid: shouldUpdateHwid ? hwid : user.hwid,
        },
      });
    }

    // LICENSE - Activate license for existing user
    if (type === "license") {
      const { username, key } = params;

      if (!username || !key) {
        return jsonResponse({ success: false, message: "Missing required fields" });
      }

      const { data: license } = await supabase
        .from("licenses")
        .select("*")
        .eq("license_key", key)
        .eq("app_id", appId)
        .maybeSingle();

      // Generic license error
      if (!license || !license.enabled || license.used_count >= license.max_uses) {
        console.log(`[KeyAuth] License activation failed for key: ${key}`);
        return jsonResponse({ success: false, message: "Invalid or unavailable license" });
      }

      const { data: user } = await supabase
        .from("app_users")
        .select("*")
        .eq("username", username)
        .eq("app_id", appId)
        .maybeSingle();

      if (!user) {
        console.log(`[KeyAuth] License activation failed - user not found: ${username}`);
        return jsonResponse({ success: false, message: "License activation failed" });
      }

      // Calculate new expiration
      let newExpiration = null;
      if (license.duration_days !== null) {
        const baseDate = user.subscription_expires 
          ? new Date(Math.max(new Date(user.subscription_expires).getTime(), Date.now()))
          : new Date();
        baseDate.setDate(baseDate.getDate() + license.duration_days);
        newExpiration = baseDate.toISOString();
      }

      // Update user subscription
      await supabase
        .from("app_users")
        .update({ 
          subscription_expires: newExpiration,
          subscription_id: license.subscription_id,
        })
        .eq("id", user.id);

      // Update license usage
      await supabase
        .from("licenses")
        .update({ used_count: license.used_count + 1 })
        .eq("id", license.id);

      console.log(`[KeyAuth] License activated for: ${username}`);
      return jsonResponse({
        success: true,
        message: "License activated",
        info: { subscription_expires: newExpiration },
      });
    }

    // CHECK - Check if user subscription is valid
    if (type === "check") {
      const { username, hwid } = params;

      if (!username) {
        return jsonResponse({ success: false, message: "Missing username" });
      }

      // HWID is required when hwid_lock is enabled
      if (hwidLockEnabled && !hwid) {
        return jsonResponse({ success: false, message: "HWID is required" });
      }

      const { data: user } = await supabase
        .from("app_users")
        .select("*")
        .eq("username", username)
        .eq("app_id", appId)
        .maybeSingle();

      if (!user) {
        console.log(`[KeyAuth] Check failed - user not found: ${username}`);
        return jsonResponse({ success: false, message: "Verification failed" });
      }

      if (user.banned) {
        return jsonResponse({ success: false, message: "Account suspended" });
      }

      // HWID verification on check - strict when hwid_lock is enabled
      if (hwidLockEnabled && user.hwid && user.hwid !== hwid) {
        console.log(`[KeyAuth] HWID mismatch during check for: ${username}`);
        return jsonResponse({ success: false, message: "Device verification failed" });
      }

      if (user.subscription_expires) {
        const expires = new Date(user.subscription_expires);
        if (expires < new Date()) {
          return jsonResponse({ success: false, message: "Subscription expired" });
        }
      }

      return jsonResponse({
        success: true,
        message: "Subscription valid",
        info: {
          username: user.username,
          subscription_expires: user.subscription_expires,
          hwid: user.hwid,
        },
      });
    }

    return jsonResponse({ success: false, message: "Unknown action type" });

  } catch (error) {
    console.error("[KeyAuth] Server error:", error);
    return jsonResponse({ success: false, message: "Server error" }, 500);
  }
});

function jsonResponse(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
