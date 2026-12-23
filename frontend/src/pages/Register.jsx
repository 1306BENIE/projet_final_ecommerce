import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { register } from "../store/authSlice";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useForm from "../hooks/useForm";
import { safeRedirect } from "../utils/redirect";
import { PASSWORD_MIN, checkConfirmation, checkEmail, checkName, checkNewPassword } from "../utils/validation";
import AuthCard from "../components/auth/AuthCard";
import TextField from "../components/auth/TextField";
import FormAlert from "../components/auth/FormAlert";
import SubmitButton from "../components/ui/SubmitButton";

const validate = ({ name, email, password, confirmation }) => ({
  name: checkName(name),
  email: checkEmail(email),
  password: checkNewPassword(password),
  confirmation: checkConfirmation(password, confirmation),
});

const Register = () => {
  useDocumentTitle("Créer un compte", { noindex: true });
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const userInfo = useSelector((state) => state.auth.userInfo);
  const { field, submit, submitting, serverError } = useForm({ name: "", email: "", password: "", confirmation: "" });

  if (userInfo) return <Navigate to={redirect} replace />;

  const onSubmit = async (event) => {
    const ok = await submit(event, validate, ({ name, email, password }) => dispatch(register({ name, email, password })).unwrap());
    if (ok) toast.success("Bienvenue ! Votre compte est créé.");
  };

  return (
    <AuthCard
      title="Créer un compte"
      subtitle="Quelques secondes suffisent pour commencer vos achats."
      footer={
        <>
          Déjà un compte ?{" "}
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-brand hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={serverError} />
        <TextField label="Nom" autoComplete="name" required {...field("name")} />
        <TextField label="Email" type="email" autoComplete="email" required {...field("email")} />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          hint={`${PASSWORD_MIN} caractères minimum`}
          required
          {...field("password")}
        />
        <TextField label="Confirmer le mot de passe" type="password" autoComplete="new-password" required {...field("confirmation")} />
        <SubmitButton submitting={submitting} busyLabel="Création…" className="mt-2">
          Créer mon compte
        </SubmitButton>
      </form>
    </AuthCard>
  );
};

export default Register;
