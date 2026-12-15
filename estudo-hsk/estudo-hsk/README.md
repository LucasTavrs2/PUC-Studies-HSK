# Estudo HSK

Site de estudo para as turmas de HSK 1, 2 e 3: cada pessoa cria uma conta, escolhe a turma e encontra flashcards com cor por tom, gramática, exercícios, simulado, vídeos e um plano até a prova. O progresso fica salvo na conta, no celular e no computador.

- **HSK 1**: as 300 palavras da lista oficial do novo HSK 1, 27 explicações de gramática, exercícios e simulado no formato novo (40 itens).
- **HSK 2**: feito a partir das anotações de aula da turma e do 新HSK教程 2, mais a lista oficial; simulado no formato novo (60 itens).
- **HSK 3**: as 500 palavras novas da lista oficial do novo HSK 3, 36 explicações de gramática, exercícios e simulado no formato novo (70 itens).

O vocabulário e a gramática do HSK 1 e do HSK 3 seguem o programa oficial (《HSK考试大纲》, CLEC, publicado em 11/2025, válido a partir de 07/2026). Os exemplos e as traduções são próprios. Se o professor de vocês seguir outra ordem, dá para ajustar os arquivos de conteúdo (veja [Editar o conteúdo](#editar-o-conteúdo)).

Feito com Django + PostgreSQL, pronto para o Render.

---

## Colocar no ar (uns 15 minutos)

Você vai precisar de uma conta no [GitHub](https://github.com) e uma no [Render](https://render.com) (dá para entrar no Render com a conta do GitHub). As duas são gratuitas.

### 1. Subir o código para o GitHub

**Pelo terminal** (recomendado, porque mantém tudo certinho):

```bash
cd estudo-hsk                 # a pasta que veio no .zip
git init
git add .
git commit -m "Estudo HSK"
git branch -M main
# crie um repositório vazio em https://github.com/new (ex.: estudo-hsk) e copie o endereço dele
git remote add origin https://github.com/SEU-USUARIO/estudo-hsk.git
git push -u origin main
```

**Pelo site do GitHub** (sem terminal): crie o repositório em <https://github.com/new>, clique em *uploading an existing file* e arraste **o conteúdo** da pasta (não a pasta em si). Confira se os arquivos `.gitignore` e `.python-version` foram junto: no Mac, aperte `Cmd + Shift + .` no Finder para ver arquivos ocultos.

O repositório pode ser privado. Ninguém precisa ver o código para usar o site.

### 2. Criar o site no Render

1. No Render, clique em **New → Blueprint**.
2. Conecte sua conta do GitHub e escolha o repositório `estudo-hsk`.
3. O Render lê o arquivo `render.yaml` e mostra o que vai criar: um banco **PostgreSQL** (`estudo-hsk-db`) e o site (`estudo-hsk`), os dois no plano **Free**.
4. Ele vai pedir dois valores:
   - `DJANGO_SUPERUSER_USERNAME`: o seu usuário de administrador (ex.: `admin`)
   - `DJANGO_SUPERUSER_PASSWORD`: uma senha forte para ele
5. Clique em **Apply**. A primeira publicação leva uns 3 a 5 minutos.
6. Quando aparecer **Live**, o endereço fica no topo da página do serviço, algo como `https://estudo-hsk.onrender.com`.

Abra o endereço, crie sua conta de aluno (é diferente da de administrador) e mande o link para a turma.

### 3. Atualizar depois

Qualquer mudança que você enviar para o GitHub (`git add . && git commit -m "..." && git push`) é publicada sozinha pelo Render em alguns minutos. O progresso de todo mundo continua no banco.

---

## Limites do plano gratuito do Render

- **O site "dorme"** depois de 15 minutos sem ninguém usando. O primeiro acesso depois disso demora cerca de 1 minuto para carregar. Depois fica rápido.
- **O PostgreSQL gratuito do Render expira 30 dias depois de criado** (há mais 14 dias de tolerância para fazer upgrade; depois disso o banco e os dados são apagados). Para a prova desta semana não faz diferença. Para usar o site o ano todo, escolha uma das opções:
  - pagar o plano básico do banco no Render; ou
  - usar um banco gratuito do [Neon](https://neon.com), que não expira (1 GB, o site usa uma fração mínima disso). Crie um projeto no Neon, copie a *connection string* (começa com `postgresql://`), e no Render vá em **estudo-hsk → Environment** e troque o valor de `DATABASE_URL` por ela. Depois clique em **Manual Deploy → Deploy latest commit**. As tabelas são criadas sozinhas, mas as contas e o progresso antigos ficam no banco velho: faça a troca logo no começo, antes de a turma começar a usar, ou peça ajuda para copiar os dados.

---

## Administração

Entre em `https://SEU-SITE.onrender.com/admin/` com o usuário e a senha de administrador.

- **Perfis**: lista de alunos e a turma de cada um. A coluna **pode usar a conversa** libera a ligação com a personagem (veja abaixo).
- **Uso da conversa**: quantas falas cada pessoa mandou por dia.
- **Progressos**: quantas palavras cada um já viu e dominou.
- **Bloqueios de login**: depois de 10 senhas erradas seguidas, a conta fica bloqueada por 15 minutos (vale também para o /admin). Para liberar alguém antes, apague a linha da pessoa aqui.
- **Alguém esqueceu a senha?** Em **Usuários**, abra a conta da pessoa e clique em **Reconfigurar senha** (logo abaixo do campo de senha) para criar uma senha nova e passar para ela. O site não manda e-mail.

---

## Conversa com a personagem (IA)

Uma ligação de voz (ou de vídeo) com uma personagem. Ela conversa no nível da pessoa (HSK 1 a 4, inglês A1 a C1), pergunta do dia e da vida dela e corrige os erros numa dica abaixo da legenda. Fica em `/conversa/` e **só aparece para quem você liberar**.

| Mandarim | Inglês |
|---|---|
| 小雨 Xiǎoyǔ: calorosa e curiosa, Pequim | Sam: tranquilo e curioso, Toronto |
| 大壮 Dàzhuàng: brincalhão do nordeste (Harbin); expressões do nordeste só a partir do HSK 3 | Jack: surfista brincalhão de Sydney; gírias australianas só a partir do B1 |
| 王老师 Wáng lǎoshī: professor aposentado, sério e formal | Eleanor: diretora financeira em Londres, séria e formal |
| 糖糖 Tángtang: gamer de Xangai cheia de gíria da internet (liberada a partir do HSK 3) | Kai: skatista de Londres cheio de gíria (liberado a partir do B1) |

Toda gíria que a personagem usa aparece explicada em português na legenda e no resumo da ligação. As personagens ficam em `estudo/ia.py` (texto da personalidade) e `estudo/static/estudo/conversa.js` (desenho, voz e tom).

**Voz de cada personagem (Azure AI Speech):** cada personagem tem uma voz neural própria da Microsoft. A boca do desenho mexe junto com o som. Sem configurar, o site usa a voz do navegador, que costuma ser a mesma para todos (no Chrome do Windows só existe uma voz em chinês). Para ligar:

1. Crie uma conta grátis em portal.azure.com (pede cartão só para confirmar a identidade).
2. "Criar um recurso" → procure **Speech** (Azure AI Speech / Fala) → Criar. Região: **East US**. Tipo de preço: **Free F0**.
3. No recurso, abra **Chaves e Ponto de Extremidade** e copie a **Chave 1** e a **Localização/Região**.
4. No Render, em Environment, crie `AZURE_SPEECH_KEY` (a chave) e `AZURE_SPEECH_REGION` (ex.: `eastus`).

O plano F0 dá 500 mil caracteres de voz por mês e nunca cobra: se acabar, o site volta para a voz do navegador até o mês seguinte. Cada pessoa tem um limite diário de 8000 caracteres de voz (`CONVERSA_VOZ_LIMITE_DIA`), o que para duas pessoas cabe no grátis. Vozes usadas (em `estudo/voz.py`): 小雨 Xiaoxiao, 大壮 Yunjian, 王老师 Yunze, 糖糖 Xiaoyi, Sam Liam (Canadá), Jack William (Austrália), Eleanor Sonia (Reino Unido), Kai Elliot (Reino Unido). Vai para a Microsoft só o texto que a personagem fala.

**Câmera (chamada de vídeo):** o botão 📷 Câmera abre a câmera frontal num quadrinho no canto, como no WhatsApp. Com ela ligada, cada fala sua leva junto uma foto pequena (512 px, JPEG) para a personagem comentar de vez em quando o que vê (roupa, boné, o lugar). A foto não é salva no banco; vai só na mensagem daquela fala e não fica no histórico. A personagem foi instruída a nunca comentar corpo, peso, aparência física, idade ou etnia. Cada foto custa poucas centenas de tokens a mais por fala.

Para ligar:

1. No [console da Anthropic](https://console.anthropic.com/), crie uma chave de API (**API Keys**) e defina um limite de gasto mensal (**Limits**).
2. No Render, em **Environment** do serviço, crie a variável `ANTHROPIC_API_KEY` com a chave. **Nunca** coloque a chave no código: o repositório é público.
3. No `/admin`, em **Perfis**, marque **pode usar a conversa** nas contas que podem usar (salve com o botão no fim da lista).

Variáveis opcionais no Render:

| Variável | Padrão | Para quê |
|---|---|---|
| `CONVERSA_MODELO` | `claude-haiku-5-5` | Modelo do Claude (o Haiku é o mais barato). |
| `CONVERSA_LIMITE_DIA` | `300` | Falas por pessoa por dia; protege os créditos. |
| `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` | Voz neural de cada personagem (veja abaixo). Sem elas, usa a voz do navegador |
| `CONVERSA_VOZ_LIMITE_DIA` | Caracteres de voz por pessoa por dia (padrão 8000) |
| `CONVERSA_FALSO` | (vazio) | `1` para testar a tela com respostas prontas, sem gastar a API. |

Como funciona: o reconhecimento de voz do navegador transforma a fala em texto (no Chrome, isso passa pelo Google), o servidor manda o texto para a API do Claude e a voz do aparelho lê a resposta. O banco guarda só os níveis, o "sobre você", as lembranças da personagem (a pessoa pode apagar) e um contador de falas por dia; o texto das ligações não é salvo. Funciona melhor no Chrome (celular ou computador) e no Safari do iPhone.

---

## Segurança e dados pessoais

- O site guarda só nome de usuário, nome (opcional), senha criptografada e o progresso de estudo. Não pede e-mail nem telefone. Isso está escrito na página de cadastro.
- Cada pessoa pode apagar a própria conta e todo o progresso em **Conta → Excluir minha conta** (pede a senha para confirmar).
- No GitHub, em **Settings → Advanced Security**, deixe ligados: Dependabot alerts e security updates, push protection e CodeQL (default setup).

## Editar o conteúdo

O conteúdo de cada nível está em um único arquivo:

```
estudo/static/estudo/dados/hsk1.js
estudo/static/estudo/dados/hsk2.js
estudo/static/estudo/dados/hsk3.js
```

Dá para editar direto no site do GitHub (abra o arquivo e clique no lápis). As partes principais:

| No arquivo | O que é |
|---|---|
| `GRUPOS` | as aulas e listas que viram os baralhos dos flashcards |
| `PALAVRAS` | o vocabulário. Cada palavra: `{h:'汉字', p:'pīnyīn', t:'tradução', g:'a1'}`; `x:[frase, pinyin, tradução]` é o exemplo |
| `LICOES`, `GRAMATICA` | os pontos de gramática, lição por lição |
| `LISTAS`, `TRADUCAO`, `PREENCHER`, `ORDENAR`, `LEITURA`, `DIALOGOS`... | os exercícios |
| `VIDEOS` | as vídeo-aulas |
| `PLANO` | o plano de estudo dia a dia até a prova (no HSK 1 e 3, contado a partir da data da prova) |
| `CURSO`, `HUB`, `SIM` | baralhos, telas de exercício e partes do simulado do nível |

O pinyin precisa ter os acentos dos tons (ā á ǎ à): é deles que sai a cor de cada caractere.

Se acrescentar palavras com caracteres novos, a folha de escrita mostra o quadro vazio para esses caracteres até eles entrarem no arquivo de traços do nível (`estudo/static/estudo/tracos/hsk1.json`, `hsk2.json`, `hsk3.json`, dados do projeto [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)).

A data da prova vem marcada como 10/12/2026 nos três níveis. Cada pessoa pode trocar a sua na aba **Plano**; para mudar o padrão de uma turma inteira, troque `prova` dentro de `CURSO` no arquivo do nível.

---

## Tirar um nível do ar (ou colocar um novo)

Em `estudo/niveis.py`, cada nível tem `"pronto": True`. Mudando para `False`, quem é daquela turma vê a página "material em preparação" até você voltar para `True`. Um nível novo (HSK 4, por exemplo) precisa do arquivo de conteúdo em `dados/`, do arquivo de traços em `tracos/` e de uma entrada nova em `niveis.py`.

---

## Rodar no seu computador (opcional)

Precisa do Python 3.10 ou mais novo.

```bash
cd estudo-hsk
python -m venv .venv
source .venv/bin/activate          # no Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # opcional, para entrar no /admin
python manage.py runserver
```

Abra <http://127.0.0.1:8000>. No computador ele usa um arquivo SQLite (`db.sqlite3`), sem precisar de PostgreSQL.

Testes automáticos: `python manage.py test`

---

## Como as coisas se encaixam

```
config/            configurações do Django (banco, segurança, endereços)
estudo/
  niveis.py        as turmas e quais estão prontas
  models.py        Perfil (turma de cada pessoa) e Progresso (o que cada um fez em cada nível)
  views.py         páginas e a API que salva o progresso
  progresso.py     junta o progresso de vários aparelhos sem perder nada
  templates/       páginas (início, cadastro, entrar, conta, estudo)
  static/estudo/
    app.js         a página de estudo (flashcards, exercícios, simulado...)
    app.css        o visual da página de estudo
    dados/         o conteúdo de cada nível
    tracos/        a ordem dos traços dos caracteres
render.yaml        receita do Render (banco + site)
build.sh           o que o Render roda a cada publicação
```

O progresso é salvo primeiro no aparelho e enviado para a conta logo em seguida. Se a internet cair no meio do estudo, nada se perde: sobe quando a conexão voltar. Cada cartão e exercício guarda a hora em que foi feito, e o servidor sempre fica com a versão mais recente de cada um, então dá para usar o celular e o computador ao mesmo tempo.
