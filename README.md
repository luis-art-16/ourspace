# OURSPACE v3 — Supabase e partilha online

Esta versão liga autenticação, páginas e nota rápida partilhada ao Supabase. Mantém a interface pastel do dashboard anterior.

## 1. Instalar dependências
Na pasta do projeto React/Vite, executa:

```powershell
npm install @supabase/supabase-js lucide-react
```

## 2. Configurar as variáveis
Copia `.env.example` para `.env` na raiz do projeto (ao lado de `package.json`) e preenche:

- `VITE_SUPABASE_URL`: Supabase → Project Settings → API → Project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase → Project Settings → API Keys → chave `publishable` (ou `anon` legacy)

**Nunca uses a `service_role` / secret key no frontend.** Não partilhes o teu `.env` publicamente.

## 3. Executar a migração SQL
No Supabase, abre **SQL Editor → New query**, copia o conteúdo de `supabase/migrations/202610190001_ourspace_shared_workspace.sql` e carrega em **Run**.

## 4. Substituir os ficheiros
Faz backup da pasta `src` atual. Substitui:
- `src/App.tsx`
- `src/App.css`
- `src/index.css`

E copia a nova pasta `src/lib/` para o teu `src/`. Mantém o `src/main.tsx` atual.

## 5. Reiniciar Vite
Depois de guardar `.env`, para o servidor com `Ctrl+C` e volta a arrancar:

```powershell
npm run dev
```

## 6. Criar o espaço para os dois
1. Cria a tua conta no OURSPACE e inicia sessão. Se o Supabase exigir confirmação de email, confirma-a primeiro.
2. Cria o espaço. Se deixares o campo de convite vazio, é gerado um código automaticamente.
3. Copia esse código.
4. A tua namorada abre a aplicação online, cria a própria conta e escolhe **Entrar com código**.

Para já, a aplicação corre localmente no teu computador. Para ela entrar a partir de outra casa, teremos de publicar o frontend num serviço de hosting (por exemplo, Vercel ou Netlify) e configurar as URLs de autenticação do Supabase para o domínio publicado.

## Incluído nesta fase
- Registo e início de sessão por email/palavra-passe.
- Criar um espaço partilhado e aderir através de código.
- Páginas guardadas no Supabase e atualizadas em tempo real entre membros.
- Nota rápida guardada numa tabela partilhada e visível/editável pelos dois.
- Row Level Security (RLS) para limitar acesso a membros do espaço.
- Páginas iniciais `Life`, `Our Future Home` e `Recipe Box` criadas quando o espaço ainda não tem páginas.

## Ainda não implementado
- Publicação online (necessária para aceder de computadores diferentes sem depender do teu localhost).
- Subpáginas com hierarquia na interface, editor de blocos, capas com imagem.
- Sincronização de tarefas/calendário, mensagens, Spotify e restantes módulos.
- Fluxo de recuperação de palavra-passe e convites por email.

As tarefas, eventos e restantes widgets do dashboard ainda contêm dados demonstrativos nesta fase. Não uses ainda o protótipo como único arquivo de informação importante.
