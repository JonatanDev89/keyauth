import { Layout } from "@/components/Layout";
import { DataTable } from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Copy, Download, Trash2, RefreshCw, RotateCcw } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
interface License {
  id: string;
  license_key: string;
  duration_days: number | null;
  max_uses: number;
  used_count: number;
  enabled: boolean;
  created_at: string;
  expires_at: string | null;
}

export default function Licenses() {
  const { user } = useAuth();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    amount: 1,
    durationDays: 30,
    maxUses: 1,
    isLifetime: false,
  });

  const fetchLicenses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("licenses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setLicenses(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  const handleGenerate = async () => {
    if (!user) return;
    
    // Get user's app or create one
    let { data: apps } = await supabase
      .from("applications")
      .select("id")
      .eq("owner_id", user.id)
      .limit(1);
    
    if (!apps || apps.length === 0) {
      const { data: newApp, error: appError } = await supabase
        .from("applications")
        .insert({ name: "Minha Aplicação", owner_id: user.id })
        .select()
        .single();
      
      if (appError) {
        toast({ title: "Erro", description: appError.message, variant: "destructive" });
        return;
      }
      apps = [newApp];
    }

    const appId = apps![0].id;
    const newLicenses = [];

    for (let i = 0; i < formData.amount; i++) {
      newLicenses.push({
        app_id: appId,
        duration_days: formData.isLifetime ? null : formData.durationDays,
        max_uses: formData.maxUses,
      });
    }

    const { error } = await supabase.from("licenses").insert(newLicenses);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ 
        title: "Sucesso", 
        description: `${formData.amount} key(s) gerada(s)` 
      });
      setDialogOpen(false);
      fetchLicenses();
    }
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast({ title: "Copiado!", description: "Key copiada para a área de transferência" });
  };

  const deleteKey = async (id: string) => {
    const { error } = await supabase.from("licenses").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Deletado", description: "Key removida" });
      fetchLicenses();
    }
  };

  const renewKey = async (id: string) => {
    const { error } = await supabase
      .from("licenses")
      .update({ used_count: 0 })
      .eq("id", id);
    
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Renovada!", description: "Key renovada com sucesso" });
      fetchLicenses();
    }
  };

  const exportKeys = () => {
    const unusedKeys = licenses.filter((l) => l.used_count === 0);
    const content = unusedKeys.map((l) => l.license_key).join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keys_${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDuration = (days: number | null) => {
    if (days === null) return "Lifetime ∞";
    if (days === 1) return "1 dia";
    if (days < 30) return `${days} dias`;
    if (days === 30) return "1 mês";
    if (days === 365) return "1 ano";
    return `${days} dias`;
  };

  const columns = [
    {
      key: "license_key",
      label: "Key",
      render: (l: License) => (
        <div className="flex items-center gap-2">
          <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
            {l.license_key}
          </code>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyKey(l.license_key)}>
            <Copy className="w-3 h-3" />
          </Button>
        </div>
      ),
    },
    {
      key: "duration_days",
      label: "Duração",
      render: (l: License) => (
        <span className={`px-2 py-1 rounded text-xs border ${
          l.duration_days === null
            ? "bg-accent/10 text-accent border-accent/20"
            : "bg-primary/10 text-primary border-primary/20"
        }`}>
          {formatDuration(l.duration_days)}
        </span>
      ),
    },
    {
      key: "usage",
      label: "Uso",
      render: (l: License) => `${l.used_count}/${l.max_uses}`,
    },
    {
      key: "status",
      label: "Status",
      render: (l: License) => (
        <span
          className={`px-2 py-1 rounded text-xs border ${
            l.used_count >= l.max_uses
              ? "bg-muted/50 text-muted-foreground border-muted"
              : "bg-primary/10 text-primary border-primary/20"
          }`}
        >
          {l.used_count >= l.max_uses ? "Usada" : "Disponível"}
        </span>
      ),
    },
    {
      key: "created_at",
      label: "Criada em",
      render: (l: License) => new Date(l.created_at).toLocaleDateString("pt-BR"),
    },
    {
      key: "actions",
      label: "Ações",
      render: (l: License) => (
        <div className="flex items-center gap-1">
          {l.used_count > 0 && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-primary"
              onClick={() => renewKey(l.id)}
              title="Renovar key"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-destructive"
            onClick={() => deleteKey(l.id)}
            title="Deletar key"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground text-glow">Licenses</h1>
            <p className="text-muted-foreground mt-1">Gerencie suas keys de licença</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportKeys}>
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </Button>
            <Button variant="outline" onClick={fetchLicenses} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="cyber">
                  <Plus className="w-4 h-4 mr-2" />
                  Gerar Keys
                </Button>
              </DialogTrigger>
              <DialogContent className="glass cyber-border">
                <DialogHeader>
                  <DialogTitle className="font-display text-glow">Gerar Novas Keys</DialogTitle>
                  <DialogDescription>Configure as opções da licença</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <Label>Quantidade</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label>Lifetime (sem expiração)</Label>
                    <Switch
                      checked={formData.isLifetime}
                      onCheckedChange={(checked) => setFormData({ ...formData, isLifetime: checked })}
                    />
                  </div>

                  {!formData.isLifetime && (
                    <div>
                      <Label>Duração (dias)</Label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.durationDays}
                        onChange={(e) => setFormData({ ...formData, durationDays: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Presets: 1 (dia), 7 (semana), 30 (mês), 365 (ano)
                      </p>
                    </div>
                  )}

                  <div>
                    <Label>Máximo de usos</Label>
                    <Input
                      type="number"
                      min={1}
                      value={formData.maxUses}
                      onChange={(e) => setFormData({ ...formData, maxUses: Number(e.target.value) })}
                    />
                  </div>

                  <Button className="w-full" variant="cyber" onClick={handleGenerate}>
                    Gerar {formData.amount} Key{formData.amount > 1 ? "s" : ""}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Carregando...</div>
        ) : (
          <DataTable columns={columns} data={licenses} />
        )}
      </div>
    </Layout>
  );
}
