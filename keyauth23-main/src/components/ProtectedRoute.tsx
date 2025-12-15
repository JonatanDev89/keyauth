import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading, isApproved, signOut, refreshProfile } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isApproved) {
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
              Sua conta precisa ser aprovada pelo administrador antes de acessar o painel.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={signOut} className="flex-1">
                Voltar ao Login
              </Button>
              <Button onClick={refreshProfile} className="flex-1">
                Verificar Aprovação
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
