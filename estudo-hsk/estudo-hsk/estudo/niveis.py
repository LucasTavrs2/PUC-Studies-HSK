"""
As turmas do site. Para colocar um nível no ar:
  1. ponha o arquivo de conteúdo em estudo/static/estudo/dados/hsk<N>.js
  2. ponha os traços dos caracteres em estudo/static/estudo/tracos/hsk<N>.json
  3. mude "pronto" para True aqui embaixo
"""

NIVEIS = {
    "1": {
        "gram_titulo": "Gramática, unidade por unidade",
        "gram_intro": "Os 70 pontos de gramática do programa oficial do HSK 1, agrupados em 27 explicações. Cada uma traz a regra, exemplos com áudio e o erro mais comum.",
        "ex_intro": "Audição e leitura como no novo HSK 1, mais escrita e tradução para as provas da turma.",
        "rodape": "Vocabulário: as 300 palavras da lista oficial do novo HSK 1 (《HSK考试大纲》, CLEC, 11/2025), com traduções e exemplos próprios. Gramática a partir dos 70 pontos do mesmo programa.",
        "nome": "HSK 1",
        "livro": "新HSK教程 1",
        "pronto": True,
        "titulo": "Revisão HSK 1",
        "kicker": "Lista oficial do novo HSK 1 · 300 palavras",
        "lede": (
            "Flashcards das 300 palavras, gramática por unidade, exercícios e simulado "
            "no formato do novo HSK 1."
        ),
    },
    "2": {
        "gram_titulo": "Gramática, lição por lição",
        "gram_intro": 'Cada ponto traz a regra, exemplos com áudio e o erro mais comum. <span class="tag book">do livro</span> marca o que não aparece nas anotações de aula: confira no livro.',
        "ex_intro": "Audição, leitura e escrita como no novo HSK 2, mais as listas no estilo da professora.",
        "rodape": "Vocabulário: anotações de aula da turma (aulas 1 a 26), as listas de palavras e o caderno de escrita da professora, mais a lista oficial do novo HSK 2 (2025) para o que ficou de fora. Gramática organizada pelas lições do 新HSK教程 2 (FLTRP, 2026).",
        "nome": "HSK 2",
        "livro": "新HSK教程 2",
        "pronto": True,
        "titulo": "Revisão HSK 2",
        "kicker": "Lições 1 a 8 · Instituto Confúcio PUC-Rio",
        "lede": (
            "Flashcards, gramática e exercícios no formato da prova, feitos a partir "
            "das anotações de aula da turma e completados com o que o livro ensina."
        ),
    },
    "3": {
        "gram_titulo": "Gramática, unidade por unidade",
        "gram_intro": "Os 96 pontos de gramática do programa oficial do HSK 3, agrupados por tema. Cada explicação traz a regra, exemplos com áudio e o erro mais comum.",
        "ex_intro": "Audição, leitura e escrita como no novo HSK 3, mais listas e tradução para as provas da turma.",
        "rodape": "Vocabulário: as 500 palavras novas da lista oficial do novo HSK 3 (《HSK考试大纲》, CLEC, 11/2025), com traduções e exemplos próprios. Gramática a partir dos 96 pontos do mesmo programa.",
        "nome": "HSK 3",
        "livro": "新HSK教程 3",
        "pronto": True,
        "titulo": "Revisão HSK 3",
        "kicker": "Lista oficial do novo HSK 3 · 500 palavras novas",
        "lede": (
            "Flashcards das 500 palavras novas, gramática por unidade, exercícios e simulado "
            "no formato do novo HSK 3."
        ),
    },
}

ESCOLHAS = [(k, v["nome"]) for k, v in NIVEIS.items()]


def nivel(codigo):
    return NIVEIS.get(str(codigo))


def prontos():
    return [(k, v) for k, v in NIVEIS.items() if v["pronto"]]
