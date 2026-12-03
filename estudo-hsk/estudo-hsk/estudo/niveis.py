"""
As turmas do site. Para colocar um nível no ar:
  1. ponha o arquivo de conteúdo em estudo/static/estudo/dados/hsk<N>.js
  2. ponha os traços dos caracteres em estudo/static/estudo/tracos/hsk<N>.json
  3. mude "pronto" para True aqui embaixo
"""

NIVEIS = {
    "1": {
        "nome": "HSK 1",
        "livro": "新HSK教程 1",
        "pronto": False,
        "titulo": "Revisão HSK 1",
        "kicker": "Novo HSK 1",
        "lede": "Flashcards, gramática e exercícios no formato da prova do novo HSK 1.",
    },
    "2": {
        "nome": "HSK 2",
        "livro": "新HSK教程 2",
        "pronto": True,
        "titulo": "Revisão HSK 2",
        "kicker": "Lições 1 a 7 · Instituto Confúcio PUC-Rio",
        "lede": (
            "Flashcards, gramática e exercícios no formato da prova, feitos a partir "
            "das anotações de aula da turma e completados com o que o livro ensina."
        ),
    },
    "3": {
        "nome": "HSK 3",
        "livro": "新HSK教程 3",
        "pronto": False,
        "titulo": "Revisão HSK 3",
        "kicker": "Novo HSK 3",
        "lede": "Flashcards, gramática e exercícios no formato da prova do novo HSK 3.",
    },
}

ESCOLHAS = [(k, v["nome"]) for k, v in NIVEIS.items()]


def nivel(codigo):
    return NIVEIS.get(str(codigo))


def prontos():
    return [(k, v) for k, v in NIVEIS.items() if v["pronto"]]
