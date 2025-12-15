import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Terminal, Key, AlertCircle, RefreshCw } from "lucide-react";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const navigate = useNavigate();

  const checkApprovalAndRedirect = async (userId: string) => {
    console.log("Checking approval for user:", userId);
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("approved")
      .eq("id", userId)
      .maybeSingle();
    
    console.log("Profile data:", profile, "Error:", error);
    
    if (profile?.approved === true) {
      console.log("User approved, navigating to home");
      navigate("/");
      return true;
    } else {
      console.log("User not approved, showing pending screen");
      setCurrentUserId(userId);
      setPendingApproval(true);
      return false;
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      console.log("Initial session check:", session?.user?.email);
      
      if (session?.user) {
        await checkApprovalAndRedirect(session.user.id);
      }
      setCheckingSession(false);
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth state changed:", event, session?.user?.email);
      
      if (event === "SIGNED_IN" && session?.user) {
        await checkApprovalAndRedirect(session.user.id);
      } else if (event === "SIGNED_OUT") {
        setPendingApproval(false);
        setCurrentUserId(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogin = async () => {
    console.log("Attempting login for:", email);
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      console.error("Login error:", error);
      if (error.message.includes("Invalid login credentials")) {
        toast.error("Email ou senha incorretos");
      } else if (error.message.includes("Email not confirmed")) {
        toast.error("Email não confirmado. Verifique sua caixa de entrada.");
      } else {
        toast.error(error.message);
      }
      return false;
    }

    console.log("Login successful:", data.user?.email);
    toast.success("Login realizado!");
    return true;
  };

  const handleSignUp = async () => {
    console.log("Attempting signup for:", email, "with display name:", displayName);
    
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          display_name: displayName,
        },
      },
    });

    if (error) {
      console.error("Signup error:", error);
      if (error.message.includes("already registered")) {
        toast.error("Este email já está cadastrado. Tente fazer login.");
      } else if (error.message.includes("Password")) {
        toast.error("Senha muito fraca. Use pelo menos 6 caracteres.");
      } else {
        toast.error(error.message);
      }
      return false;
    }

    console.log("Signup response:", data);

    // Check if email confirmation is required
    if (data.user && !data.session) {
      console.log("Email confirmation required");
      toast.info("Verifique seu email para confirmar a conta");
      return false;
    }

    if (data.user && data.session) {
      console.log("Signup successful, session created");
      // Update display name in profile
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ display_name: displayName })
        .eq("id", data.user.id);
      
      if (updateError) {
        console.error("Error updating display name:", updateError);
      }
      
      toast.success("Conta criada! Aguarde aprovação do administrador.");
      return true;
    }

    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedEmail = email.trim();
    
    if (!trimmedEmail || !password) {
      toast.error("Preencha todos os campos");
      return;
    }

    if (!isLogin && !displayName.trim()) {
      toast.error("Preencha o nome de exibição");
      return;
    }

    if (password.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Email inválido");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await handleLogin();
      } else {
        await handleSignUp();
      }
    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("Erro inesperado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setPendingApproval(false);
    setCurrentUserId(null);
    toast.success("Logout realizado");
  };

  const handleCheckApproval = async () => {
    if (currentUserId) {
      setLoading(true);
      const approved = await checkApprovalAndRedirect(currentUserId);
      if (!approved) {
        toast.info("Ainda aguardando aprovação");
      }
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (pendingApproval) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-lg p-8 shadow-lg text-center">
            <div className="p-4 bg-yellow-500/10 rounded-full w-fit mx-auto mb-6">
              <AlertCircle className="h-12 w-12 text-yellow-500" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-4 font-mono">
              Aguardando Aprovação
            </h2>
            <p className="text-muted-foreground mb-6">
              Sua conta foi criada mas precisa ser aprovada pelo administrador antes de acessar o painel.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleLogout} className="flex-1">
                Sair
              </Button>
              <Button onClick={handleCheckApproval} disabled={loading} className="flex-1">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Verificar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
              <Key className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground font-mono">
            ZRider<span className="text-primary">Auth</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            Sistema de autenticação e licenciamento
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg p-6 shadow-lg">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
            <Terminal className="h-4 w-4 text-primary" />
            <span className="text-sm text-muted-foreground font-mono">
              {isLogin ? "// login" : "// register"}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="displayName" className="text-foreground">
                  Nome de Exibição
                </Label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="Seu nome ou empresa"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="bg-background border-border focus:border-primary"
                  disabled={loading}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background border-border focus:border-primary"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground">
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background border-border focus:border-primary"
                disabled={loading}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Aguarde...
                </>
              ) : isLogin ? (
                "Entrar"
              ) : (
                "Criar conta"
              )}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setDisplayName("");
              }}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
              disabled={loading}
            >
              {isLogin
                ? "Não tem uma conta? Cadastre-se"
                : "Já tem uma conta? Entre"}
            </button>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6 font-mono">
          <span className="text-primary">$</span> secure_auth --version 2.0
        </p>
      </div>
    </div>
  );
};

export default Auth;