from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm

from .bloqueio import minutos_restantes
from .niveis import NIVEIS


def _escolhas_turma():
    return [
        (k, v["nome"] + ("" if v["pronto"] else " (material em preparação)")) for k, v in NIVEIS.items()
    ]


class CadastroForm(UserCreationForm):
    first_name = forms.CharField(
        label="Seu nome",
        max_length=150,
        required=False,
        help_text="Opcional. Aparece no topo da página.",
        widget=forms.TextInput(attrs={"autocomplete": "given-name"}),
    )
    nivel = forms.ChoiceField(label="Sua turma", choices=_escolhas_turma, widget=forms.RadioSelect, initial="2")

    class Meta(UserCreationForm.Meta):
        model = get_user_model()
        fields = ("first_name", "username")
        labels = {"username": "Nome de usuário"}
        help_texts = {"username": "É com ele que você entra. Letras, números e . _ - @ +, sem espaço."}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["username"].widget.attrs.update(
            {"autocapitalize": "none", "autocorrect": "off", "spellcheck": "false", "autocomplete": "username"}
        )
        self.fields["password1"].label = "Senha"
        self.fields["password1"].help_text = "Pelo menos 6 caracteres, sem ser só números."
        self.fields["password2"].label = "Repita a senha"
        self.fields["password2"].help_text = ""
        # Django 5.1+ tem a opção de cadastrar sem senha; aqui a senha é obrigatória
        self.fields.pop("usable_password", None)

    def clean_username(self):
        nome = self.cleaned_data["username"].strip()
        User = get_user_model()
        if User._default_manager.filter(username__iexact=nome).exists():
            raise forms.ValidationError("Já existe uma conta com esse nome de usuário. Escolha outro.")
        return nome


class EntrarForm(AuthenticationForm):
    error_messages = {
        "invalid_login": "Usuário ou senha não conferem. Confira e tente de novo.",
        "inactive": "Esta conta está desativada.",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["username"].label = "Nome de usuário"
        self.fields["username"].widget.attrs.update(
            {"autocapitalize": "none", "autocorrect": "off", "spellcheck": "false"}
        )
        self.fields["password"].label = "Senha"

    def clean(self):
        minutos = minutos_restantes(self.cleaned_data.get("username"))
        if minutos:
            raise forms.ValidationError(
                f"Muitas tentativas com senha errada. Por segurança, esta conta fica bloqueada "
                f"por mais {minutos} minuto{'s' if minutos > 1 else ''}.",
                code="bloqueado",
            )
        return super().clean()


class ContaForm(forms.Form):
    first_name = forms.CharField(label="Seu nome", max_length=150, required=False)
    nivel = forms.ChoiceField(label="Sua turma", choices=_escolhas_turma, widget=forms.RadioSelect)


class ExcluirContaForm(forms.Form):
    senha = forms.CharField(
        label="Digite sua senha para confirmar",
        widget=forms.PasswordInput(attrs={"autocomplete": "current-password"}),
    )

    def __init__(self, user, *args, **kwargs):
        self.user = user
        super().__init__(*args, **kwargs)

    def clean_senha(self):
        senha = self.cleaned_data["senha"]
        if not self.user.check_password(senha):
            raise forms.ValidationError("Senha incorreta.")
        return senha
