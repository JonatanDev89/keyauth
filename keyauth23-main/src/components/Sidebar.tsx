import { cn } from "@/lib/utils";
import { Home, Key, Users, Terminal, Book, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const navigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Licenses", href: "/licenses", icon: Key },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "API Docs", href: "/docs", icon: Book },
];

export function Sidebar() {
  const location = useLocation();
  const { user, profile, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Logout realizado com sucesso!");
  };

  return (
    <aside className="w-64 min-h-screen bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-cyber flex items-center justify-center box-glow">
            <Terminal className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg text-foreground text-glow">
              ZRiderAuth
            </h1>
            <p className="text-xs text-muted-foreground">API Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="px-3 space-y-1 flex-1">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-primary/10 text-primary border border-primary/30 box-glow"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-3">
        {/* User Info */}
        <div className="glass rounded-lg p-3 cyber-border">
          <p className="text-xs text-muted-foreground mb-1">Logado como</p>
          <p className="text-sm text-foreground truncate font-mono">
            {profile?.display_name || user?.email || "..."}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-1">
            {user?.email}
          </p>
        </div>

        {/* Status & Logout */}
        <div className="flex items-center justify-between">
          <div className="glass rounded-lg p-2 cyber-border flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-primary">Online</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
