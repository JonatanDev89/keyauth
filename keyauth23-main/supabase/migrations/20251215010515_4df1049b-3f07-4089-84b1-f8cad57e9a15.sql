-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table (security best practice)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Create applications table
CREATE TABLE public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    secret TEXT NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    version TEXT DEFAULT '1.0',
    enabled BOOLEAN DEFAULT true,
    hwid_lock BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create subscription_levels table
CREATE TABLE public.subscription_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create licenses table with KeyAuth format
CREATE TABLE public.licenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    license_key TEXT NOT NULL UNIQUE,
    subscription_id UUID REFERENCES public.subscription_levels(id),
    duration_days INTEGER DEFAULT 30,
    max_uses INTEGER DEFAULT 1,
    used_count INTEGER DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create app_users table (users who authenticate via KeyAuth)
CREATE TABLE public.app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    email TEXT,
    hwid TEXT,
    ip TEXT,
    subscription_id UUID REFERENCES public.subscription_levels(id),
    subscription_expires TIMESTAMP WITH TIME ZONE,
    banned BOOLEAN DEFAULT false,
    ban_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    last_login TIMESTAMP WITH TIME ZONE,
    UNIQUE(app_id, username)
);

-- Create sessions table
CREATE TABLE public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.app_users(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL UNIQUE,
    ip TEXT,
    hwid TEXT,
    validated BOOLEAN DEFAULT false,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_variables table
CREATE TABLE public.user_variables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.app_users(id) ON DELETE CASCADE NOT NULL,
    var_name TEXT NOT NULL,
    var_value TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(user_id, var_name)
);

-- Create logs table
CREATE TABLE public.logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.app_users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    message TEXT,
    ip TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create blacklist table
CREATE TABLE public.blacklist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('ip', 'hwid')),
    value TEXT NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(app_id, type, value)
);

-- Function to generate license key in format ######-zryder-#######
CREATE OR REPLACE FUNCTION public.generate_license_key()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..6 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    result := result || '-zryder-';
    FOR i IN 1..7 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    RETURN result;
END;
$$;

-- Trigger to auto-generate license key
CREATE OR REPLACE FUNCTION public.set_license_key()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.license_key IS NULL OR NEW.license_key = '' THEN
        NEW.license_key := public.generate_license_key();
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_license_key
BEFORE INSERT ON public.licenses
FOR EACH ROW
EXECUTE FUNCTION public.set_license_key();

-- Enable RLS on all tables
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_variables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blacklist ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id AND role = _role
    )
$$;

-- RLS Policies for applications
CREATE POLICY "Owners can manage their apps" ON public.applications
    FOR ALL USING (auth.uid() = owner_id);

-- RLS Policies for subscription_levels
CREATE POLICY "App owners can manage subscriptions" ON public.subscription_levels
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );

-- RLS Policies for licenses
CREATE POLICY "App owners can manage licenses" ON public.licenses
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );

-- RLS Policies for app_users
CREATE POLICY "App owners can manage app users" ON public.app_users
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );

-- RLS Policies for sessions
CREATE POLICY "App owners can view sessions" ON public.sessions
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );

-- RLS Policies for user_variables
CREATE POLICY "App owners can manage user variables" ON public.user_variables
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.app_users au
            JOIN public.applications a ON a.id = au.app_id
            WHERE au.id = user_id AND a.owner_id = auth.uid()
        )
    );

-- RLS Policies for logs
CREATE POLICY "App owners can view logs" ON public.logs
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );

-- RLS Policies for blacklist
CREATE POLICY "App owners can manage blacklist" ON public.blacklist
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.applications WHERE id = app_id AND owner_id = auth.uid())
    );