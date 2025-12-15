import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Copy, Download, Shield, Lock, AlertTriangle } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function Docs() {
  const apiEndpoint = "https://drhgfevzkfeipakrxrsi.supabase.co/functions/v1/keyauth";
  
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Copiado!", description: "Código copiado para a área de transferência" });
  };

  const downloadDocs = () => {
    const docContent = `# KeyAuth API - Documentação Completa

## ⚠️ IMPORTANTE: Autenticação da API

Todas as requisições DEVEM incluir o header \`x-api-key\` com sua API Key única.
Sua API Key está disponível no Dashboard em "Configuração da API".

## Endpoint da API
${apiEndpoint}

## Headers Obrigatórios
- Content-Type: application/json
- x-api-key: SUA_API_KEY_AQUI

## Formato das Keys
ZRIDER-XXXX-XXXX-XXXX
Exemplo: ZRIDER-H8DJ-G6K3-3K8D

## Sistema de Segurança

### Rate Limiting
- 20 requisições por minuto por IP
- Requisições excedentes retornam erro 429

### HWID Lock (Hardware ID)
O sistema trava cada licença a um único dispositivo:

1. **Primeiro acesso**: HWID é capturado e travado ao usuário
2. **Próximos acessos**: HWID deve coincidir com o registrado
3. **Troca de dispositivo**: Admin deve resetar HWID no painel /clients

## Endpoints Disponíveis

### 1. REGISTER - Registrar novo usuário
Registra um novo usuário usando uma key de licença.

**Request:**
\`\`\`json
{
  "type": "register",
  "username": "string (3-50 chars)",
  "password": "string (6-100 chars)", 
  "key": "string",
  "hwid": "string (obrigatório se HWID Lock ativado)"
}
\`\`\`

**Response (sucesso):**
\`\`\`json
{
  "success": true,
  "message": "User registered successfully",
  "info": {
    "username": "usuario",
    "subscription_expires": "2025-01-15T00:00:00Z",
    "hwid": "ABC123..."
  }
}
\`\`\`

### 2. LOGIN - Autenticar usuário
Faz login com username e password. Verifica HWID obrigatoriamente.

**Request:**
\`\`\`json
{
  "type": "login",
  "username": "string",
  "password": "string",
  "hwid": "string (obrigatório)"
}
\`\`\`

**Response (sucesso):**
\`\`\`json
{
  "success": true,
  "message": "Login successful",
  "info": {
    "username": "usuario",
    "subscription_expires": "2025-01-15T00:00:00Z",
    "hwid": "ABC123..."
  }
}
\`\`\`

### 3. LICENSE - Ativar nova licença
Ativa uma nova key para usuário existente.

**Request:**
\`\`\`json
{
  "type": "license",
  "username": "string",
  "key": "string"
}
\`\`\`

**Response (sucesso):**
\`\`\`json
{
  "success": true,
  "message": "License activated",
  "info": {
    "subscription_expires": "2025-02-15T00:00:00Z"
  }
}
\`\`\`

### 4. CHECK - Verificar assinatura
Verifica se a assinatura do usuário está válida. Também verifica HWID.

**Request:**
\`\`\`json
{
  "type": "check",
  "username": "string",
  "hwid": "string (obrigatório)"
}
\`\`\`

**Response (sucesso):**
\`\`\`json
{
  "success": true,
  "message": "Subscription valid",
  "info": {
    "username": "usuario",
    "subscription_expires": "2025-01-15T00:00:00Z",
    "hwid": "ABC123..."
  }
}
\`\`\`

## Respostas de Erro
\`\`\`json
{
  "success": false,
  "message": "Descrição do erro"
}
\`\`\`

Possíveis mensagens de erro:
- "API key required" (401) - Header x-api-key ausente
- "Invalid API key" (403) - API key inválida
- "Application is disabled" (403) - Aplicação desativada
- "Too many requests" (429) - Rate limit excedido
- "Invalid credentials" - Usuário ou senha inválidos
- "Device verification failed" - HWID não autorizado
- "Account suspended" - Usuário banido
- "Subscription expired" - Assinatura expirada
- "Invalid or unavailable license" - Licença inválida ou já usada

## Exemplo de Implementação em C#

\`\`\`csharp
using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Management;
using System.Threading.Tasks;

public class KeyAuthClient
{
    private readonly HttpClient _client;
    private readonly string _apiUrl = "${apiEndpoint}";
    private readonly string _apiKey;
    private readonly string _hwid;

    public KeyAuthClient(string apiKey)
    {
        _client = new HttpClient();
        _apiKey = apiKey;
        _hwid = GetHardwareId();
        
        // Adiciona o header x-api-key
        _client.DefaultRequestHeaders.Add("x-api-key", _apiKey);
    }

    private string GetHardwareId()
    {
        try
        {
            using var searcher = new ManagementObjectSearcher("SELECT ProcessorId FROM Win32_Processor");
            foreach (ManagementObject mo in searcher.Get())
            {
                return mo["ProcessorId"]?.ToString() ?? "UNKNOWN";
            }
        }
        catch { }
        return Environment.MachineName + "-" + Environment.UserName;
    }

    public async Task<KeyAuthResponse> Register(string username, string password, string key)
    {
        var payload = new { type = "register", username, password, key, hwid = _hwid };
        return await SendRequest(payload);
    }

    public async Task<KeyAuthResponse> Login(string username, string password)
    {
        var payload = new { type = "login", username, password, hwid = _hwid };
        return await SendRequest(payload);
    }

    public async Task<KeyAuthResponse> License(string username, string key)
    {
        var payload = new { type = "license", username, key };
        return await SendRequest(payload);
    }

    public async Task<KeyAuthResponse> Check(string username)
    {
        var payload = new { type = "check", username, hwid = _hwid };
        return await SendRequest(payload);
    }

    private async Task<KeyAuthResponse> SendRequest(object payload)
    {
        var json = JsonSerializer.Serialize(payload);
        var content = new StringContent(json, Encoding.UTF8, "application/json");
        var response = await _client.PostAsync(_apiUrl, content);
        var responseBody = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<KeyAuthResponse>(responseBody);
    }
}

public class KeyAuthResponse
{
    public bool success { get; set; }
    public string message { get; set; }
    public KeyAuthInfo info { get; set; }
}

public class KeyAuthInfo
{
    public string username { get; set; }
    public string subscription_expires { get; set; }
    public string hwid { get; set; }
}

// ============================================
// EXEMPLO DE USO
// ============================================

class Program
{
    static async Task Main(string[] args)
    {
        // Sua API Key do Dashboard
        var keyAuth = new KeyAuthClient("SUA_API_KEY_AQUI");
        
        Console.Write("Username: ");
        string username = Console.ReadLine();
        
        Console.Write("Senha: ");
        string password = Console.ReadLine();
        
        Console.Write("Key de licença: ");
        string key = Console.ReadLine();
        
        var result = await keyAuth.Register(username, password, key);
        
        if (result.success)
        {
            Console.WriteLine("✓ Registrado com sucesso!");
            Console.WriteLine(\$"Expira em: {result.info.subscription_expires ?? "Lifetime"}");
            Console.WriteLine(\$"HWID travado: {result.info.hwid}");
        }
        else
        {
            var login = await keyAuth.Login(username, password);
            if (login.success)
            {
                Console.WriteLine(\$"✓ Bem-vindo de volta, {login.info.username}!");
            }
            else
            {
                Console.WriteLine(\$"✗ Erro: {login.message}");
            }
        }
    }
}
\`\`\`

## Fluxo de Uso

1. **Obtenha sua API Key** no Dashboard em "Configuração da API"
2. **Administrador gera keys** no painel em /licenses
3. **Usuário recebe a key** (por compra, promoção, etc)
4. **No seu aplicativo**, inclua o header x-api-key com sua API Key
5. **Seu app chama a API** com type: "register" enviando HWID
6. **Se sucesso**, usuário registrado e HWID travado
7. **Próximos acessos**, usar type: "login" com HWID
8. **Verificar validade**, usar type: "check" periodicamente
`;

    const blob = new Blob([docContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "keyauth-api-docs.md";
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Download iniciado!", description: "Documento salvo como keyauth-api-docs.md" });
  };

  const csharpCode = `using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Management;
using System.Threading.Tasks;

public class KeyAuthClient
{
    private readonly HttpClient _client;
    private readonly string _apiUrl = "${apiEndpoint}";
    private readonly string _apiKey;
    private readonly string _hwid;

    public KeyAuthClient(string apiKey)
    {
        _client = new HttpClient();
        _apiKey = apiKey;
        _hwid = GetHardwareId();
        
        // IMPORTANTE: Header obrigatório para autenticação
        _client.DefaultRequestHeaders.Add("x-api-key", _apiKey);
    }

    /// <summary>
    /// Obtém o HWID do dispositivo (usando ProcessorId)
    /// </summary>
    private string GetHardwareId()
    {
        try
        {
            using var searcher = new ManagementObjectSearcher("SELECT ProcessorId FROM Win32_Processor");
            foreach (ManagementObject mo in searcher.Get())
            {
                return mo["ProcessorId"]?.ToString() ?? "UNKNOWN";
            }
        }
        catch { }
        return Environment.MachineName + "-" + Environment.UserName;
    }

    /// <summary>
    /// Registrar novo usuário - envia username, password, key e HWID
    /// </summary>
    public async Task<KeyAuthResponse> Register(string username, string password, string key)
    {
        var payload = new { type = "register", username, password, key, hwid = _hwid };
        return await SendRequest(payload);
    }

    /// <summary>
    /// Login com username, password e HWID
    /// </summary>
    public async Task<KeyAuthResponse> Login(string username, string password)
    {
        var payload = new { type = "login", username, password, hwid = _hwid };
        return await SendRequest(payload);
    }

    /// <summary>
    /// Ativar nova licença para usuário existente
    /// </summary>
    public async Task<KeyAuthResponse> License(string username, string key)
    {
        var payload = new { type = "license", username, key };
        return await SendRequest(payload);
    }

    /// <summary>
    /// Verificar se a assinatura está válida (com verificação de HWID)
    /// </summary>
    public async Task<KeyAuthResponse> Check(string username)
    {
        var payload = new { type = "check", username, hwid = _hwid };
        return await SendRequest(payload);
    }

    private async Task<KeyAuthResponse> SendRequest(object payload)
    {
        var json = JsonSerializer.Serialize(payload);
        var content = new StringContent(json, Encoding.UTF8, "application/json");
        var response = await _client.PostAsync(_apiUrl, content);
        var responseBody = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<KeyAuthResponse>(responseBody);
    }
}

public class KeyAuthResponse
{
    public bool success { get; set; }
    public string message { get; set; }
    public KeyAuthInfo info { get; set; }
}

public class KeyAuthInfo
{
    public string username { get; set; }
    public string subscription_expires { get; set; }
    public string hwid { get; set; }
}

// ============================================
// EXEMPLO DE USO NO SEU APLICATIVO
// ============================================

class Program
{
    static async Task Main(string[] args)
    {
        // Sua API Key única (encontre no Dashboard)
        var keyAuth = new KeyAuthClient("SUA_API_KEY_DO_DASHBOARD");
        
        Console.Write("Username: ");
        string username = Console.ReadLine();
        
        Console.Write("Senha: ");
        string password = Console.ReadLine();
        
        Console.Write("Key de licença: ");
        string key = Console.ReadLine();
        
        // HWID é enviado automaticamente
        var result = await keyAuth.Register(username, password, key);
        
        if (result.success)
        {
            Console.WriteLine("✓ Registrado com sucesso!");
            Console.WriteLine($"Expira em: {result.info.subscription_expires ?? "Lifetime"}");
            Console.WriteLine($"HWID travado: {result.info.hwid}");
        }
        else
        {
            var login = await keyAuth.Login(username, password);
            if (login.success)
            {
                Console.WriteLine($"✓ Bem-vindo de volta, {login.info.username}!");
            }
            else
            {
                Console.WriteLine($"✗ Erro: {login.message}");
                if (login.message.Contains("Device"))
                {
                    Console.WriteLine("Contate o admin para resetar seu HWID.");
                }
            }
        }
    }
}`;

  const pythonCode = `import requests
import json
import platform
import hashlib

class KeyAuthClient:
    def __init__(self, api_key: str):
        self.api_url = "${apiEndpoint}"
        self.api_key = api_key
        self.hwid = self._get_hwid()
        self.headers = {
            "Content-Type": "application/json",
            "x-api-key": self.api_key  # Header obrigatório!
        }
    
    def _get_hwid(self) -> str:
        """Gera um HWID único baseado no hardware"""
        data = platform.node() + platform.processor() + platform.machine()
        return hashlib.sha256(data.encode()).hexdigest()[:32]
    
    def register(self, username: str, password: str, key: str) -> dict:
        """Registrar novo usuário com uma key de licença"""
        payload = {
            "type": "register", 
            "username": username, 
            "password": password, 
            "key": key,
            "hwid": self.hwid
        }
        return self._send_request(payload)
    
    def login(self, username: str, password: str) -> dict:
        """Login com usuário e senha"""
        payload = {
            "type": "login", 
            "username": username, 
            "password": password,
            "hwid": self.hwid  # HWID obrigatório no login
        }
        return self._send_request(payload)
    
    def license(self, username: str, key: str) -> dict:
        """Ativar uma nova key para usuário existente"""
        payload = {"type": "license", "username": username, "key": key}
        return self._send_request(payload)
    
    def check(self, username: str) -> dict:
        """Verificar se a assinatura do usuário está válida"""
        payload = {
            "type": "check", 
            "username": username,
            "hwid": self.hwid  # HWID obrigatório no check
        }
        return self._send_request(payload)
    
    def _send_request(self, payload: dict) -> dict:
        response = requests.post(
            self.api_url, 
            json=payload, 
            headers=self.headers
        )
        return response.json()

# === EXEMPLO DE USO ===
if __name__ == "__main__":
    # Sua API Key do Dashboard
    keyauth = KeyAuthClient("SUA_API_KEY_DO_DASHBOARD")
    
    # Registrar com HWID automático
    result = keyauth.register("usuario", "senha123", "ZRIDER-H8DJ-G6K3-3K8D")
    print(result)
    
    # Login com HWID automático
    result = keyauth.login("usuario", "senha123")
    if result["success"]:
        print(f"Bem-vindo, {result['info']['username']}!")
    else:
        print(f"Erro: {result['message']}")`;

  const javascriptCode = `class KeyAuthClient {
    constructor(apiKey) {
        this.apiUrl = "${apiEndpoint}";
        this.apiKey = apiKey;
        this.hwid = this.getHWID();
    }

    // Gera um HWID baseado em fingerprint do navegador
    getHWID() {
        const data = [
            navigator.userAgent,
            navigator.language,
            screen.width + "x" + screen.height,
            new Date().getTimezoneOffset()
        ].join("-");
        
        // Simple hash function
        let hash = 0;
        for (let i = 0; i < data.length; i++) {
            const char = data.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(16);
    }

    async register(username, password, key) {
        return this.sendRequest({ 
            type: "register", 
            username, 
            password, 
            key, 
            hwid: this.hwid 
        });
    }

    async login(username, password) {
        return this.sendRequest({ 
            type: "login", 
            username, 
            password, 
            hwid: this.hwid 
        });
    }

    async license(username, key) {
        return this.sendRequest({ type: "license", username, key });
    }

    async check(username) {
        return this.sendRequest({ 
            type: "check", 
            username, 
            hwid: this.hwid 
        });
    }

    async sendRequest(payload) {
        const response = await fetch(this.apiUrl, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "x-api-key": this.apiKey  // Header obrigatório!
            },
            body: JSON.stringify(payload)
        });
        return response.json();
    }
}

// === EXEMPLO DE USO ===
// const keyAuth = new KeyAuthClient("SUA_API_KEY_DO_DASHBOARD");
// 
// // Registrar - HWID é enviado automaticamente
// const result = await keyAuth.register("usuario", "senha123", "ZRIDER-XXXX-XXXX-XXXX");
// console.log(result);
// 
// // Login - HWID é verificado
// const login = await keyAuth.login("usuario", "senha123");
// if (login.success) {
//     console.log(\`Bem-vindo, \${login.info.username}!\`);
// }`;

  const curlExamples = `# IMPORTANTE: Inclua sempre o header x-api-key!

# Registrar novo usuário
curl -X POST "${apiEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: SUA_API_KEY_AQUI" \\
  -d '{
    "type": "register",
    "username": "usuario",
    "password": "senha123",
    "key": "ZRIDER-XXXX-XXXX-XXXX",
    "hwid": "SEU_HWID_AQUI"
  }'

# Login
curl -X POST "${apiEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: SUA_API_KEY_AQUI" \\
  -d '{
    "type": "login",
    "username": "usuario",
    "password": "senha123",
    "hwid": "SEU_HWID_AQUI"
  }'

# Ativar nova licença
curl -X POST "${apiEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: SUA_API_KEY_AQUI" \\
  -d '{
    "type": "license",
    "username": "usuario",
    "key": "ZRIDER-YYYY-YYYY-YYYY"
  }'

# Verificar assinatura
curl -X POST "${apiEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: SUA_API_KEY_AQUI" \\
  -d '{
    "type": "check",
    "username": "usuario",
    "hwid": "SEU_HWID_AQUI"
  }'`;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground text-glow">Documentação da API</h1>
            <p className="text-muted-foreground mt-1">Como integrar o KeyAuth em seus projetos</p>
          </div>
          <Button variant="cyber" onClick={downloadDocs}>
            <Download className="w-4 h-4 mr-2" />
            Baixar Documentação
          </Button>
        </div>

        {/* Security Alert */}
        <Card className="glass border-destructive/50 bg-destructive/5">
          <CardHeader className="pb-3">
            <CardTitle className="font-display flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Autenticação Obrigatória
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Todas as requisições <strong>devem incluir</strong> o header <code className="bg-muted px-1 rounded">x-api-key</code> com sua API Key única.
              Encontre sua API Key no Dashboard em "Configuração da API".
            </p>
          </CardContent>
        </Card>

        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Endpoint da API</CardTitle>
            <CardDescription>Use este endpoint para todas as requisições</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted px-4 py-2 rounded font-mono text-sm text-primary">
                {apiEndpoint}
              </code>
              <Button variant="outline" size="icon" onClick={() => copyCode(apiEndpoint)}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Headers */}
        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Headers Obrigatórios
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <code className="bg-muted px-3 py-2 rounded">Content-Type</code>
              <code className="bg-primary/10 text-primary px-3 py-2 rounded">application/json</code>
              <code className="bg-muted px-3 py-2 rounded">x-api-key</code>
              <code className="bg-accent/10 text-accent px-3 py-2 rounded">SUA_API_KEY</code>
            </div>
          </CardContent>
        </Card>

        {/* HWID Lock */}
        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              Sistema HWID Lock
            </CardTitle>
            <CardDescription>Proteção contra uso em múltiplos dispositivos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 text-sm">
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <span className="text-primary font-bold">1.</span>
                <div>
                  <strong>Primeiro acesso</strong>
                  <p className="text-muted-foreground">O HWID enviado é capturado e travado permanentemente ao usuário</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <span className="text-primary font-bold">2.</span>
                <div>
                  <strong>Próximos acessos</strong>
                  <p className="text-muted-foreground">O HWID enviado deve coincidir com o registrado, caso contrário será bloqueado</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <span className="text-primary font-bold">3.</span>
                <div>
                  <strong>Troca de dispositivo</strong>
                  <p className="text-muted-foreground">O admin pode resetar o HWID no painel /clients para permitir novo dispositivo</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Formato das Keys</CardTitle>
            <CardDescription>As licenças seguem o padrão abaixo</CardDescription>
          </CardHeader>
          <CardContent>
            <code className="bg-muted px-4 py-2 rounded font-mono text-sm text-accent block">
              ZRIDER-XXXX-XXXX-XXXX
            </code>
            <p className="text-xs text-muted-foreground mt-2">
              Exemplo: <span className="text-primary font-mono">ZRIDER-H8DJ-G6K3-3K8D</span>
            </p>
          </CardContent>
        </Card>

        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Endpoints Disponíveis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <h4 className="font-semibold text-primary">register</h4>
                <p className="text-sm text-muted-foreground mb-2">Registra um novo usuário usando uma key de licença</p>
                <code className="text-xs bg-background px-2 py-1 rounded">
                  {"{ type: \"register\", username, password, key, hwid }"}
                </code>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <h4 className="font-semibold text-primary">login</h4>
                <p className="text-sm text-muted-foreground mb-2">Autentica um usuário existente (HWID obrigatório)</p>
                <code className="text-xs bg-background px-2 py-1 rounded">
                  {"{ type: \"login\", username, password, hwid }"}
                </code>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <h4 className="font-semibold text-primary">license</h4>
                <p className="text-sm text-muted-foreground mb-2">Ativa uma nova licença para um usuário</p>
                <code className="text-xs bg-background px-2 py-1 rounded">
                  {"{ type: \"license\", username, key }"}
                </code>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <h4 className="font-semibold text-primary">check</h4>
                <p className="text-sm text-muted-foreground mb-2">Verifica se a assinatura do usuário está válida</p>
                <code className="text-xs bg-background px-2 py-1 rounded">
                  {"{ type: \"check\", username, hwid }"}
                </code>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Exemplos de Código</CardTitle>
            <CardDescription>Copie e cole no seu projeto - não esqueça de configurar a API Key!</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="csharp" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="csharp">C#</TabsTrigger>
                <TabsTrigger value="python">Python</TabsTrigger>
                <TabsTrigger value="javascript">JavaScript</TabsTrigger>
                <TabsTrigger value="curl">cURL</TabsTrigger>
              </TabsList>
              
              <TabsContent value="csharp" className="mt-4">
                <div className="relative">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 z-10"
                    onClick={() => copyCode(csharpCode)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-[500px] overflow-y-auto">
                    <code>{csharpCode}</code>
                  </pre>
                </div>
              </TabsContent>

              <TabsContent value="python" className="mt-4">
                <div className="relative">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 z-10"
                    onClick={() => copyCode(pythonCode)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-[500px] overflow-y-auto">
                    <code>{pythonCode}</code>
                  </pre>
                </div>
              </TabsContent>

              <TabsContent value="javascript" className="mt-4">
                <div className="relative">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 z-10"
                    onClick={() => copyCode(javascriptCode)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-[500px] overflow-y-auto">
                    <code>{javascriptCode}</code>
                  </pre>
                </div>
              </TabsContent>

              <TabsContent value="curl" className="mt-4">
                <div className="relative">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 z-10"
                    onClick={() => copyCode(curlExamples)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-[500px] overflow-y-auto">
                    <code>{curlExamples}</code>
                  </pre>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Resposta da API</CardTitle>
            <CardDescription>Formato padrão das respostas</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-4 rounded-lg text-xs font-mono">
{`{
  "success": true,
  "message": "Login successful",
  "info": {
    "username": "usuario",
    "subscription_expires": "2025-01-15T00:00:00Z",
    "hwid": "ABC123..."
  }
}`}
            </pre>
          </CardContent>
        </Card>

        {/* Error Codes */}
        <Card className="glass cyber-border">
          <CardHeader>
            <CardTitle className="font-display">Códigos de Erro</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between p-2 bg-muted/50 rounded">
                <code className="text-destructive">401</code>
                <span className="text-muted-foreground">API key required - Header x-api-key ausente</span>
              </div>
              <div className="flex justify-between p-2 bg-muted/50 rounded">
                <code className="text-destructive">403</code>
                <span className="text-muted-foreground">Invalid API key - Chave inválida ou app desativado</span>
              </div>
              <div className="flex justify-between p-2 bg-muted/50 rounded">
                <code className="text-destructive">429</code>
                <span className="text-muted-foreground">Too many requests - Rate limit (20 req/min)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
