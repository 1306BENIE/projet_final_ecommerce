import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { login } from "../store/authSlice";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useForm from "../hooks/useForm";
import { safeRedirect } from "../utils/redirect";
import { checkEmail } from "../utils/validation";
import AuthCard from "../components/auth/AuthCard";
import TextField from "../components/auth/TextField";
import FormAlert from "../components/auth/FormAlert";
import SubmitButton from "../components/ui/SubmitButton";

const validate = ({ email, password }) => ({
  email: checkEmail(email),
  password: password ? "" : "Le mot de passe est obligatoire",
});

const Login = () => {
  useDocumentTitle("Connexion", { noindex: true });
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const { userInfo, sessionExpired } = useSelector((state) => state.auth);
  const { field, submit, submitting, serverError } = useForm({ email: "", password: "" });

  // Déjà connecté, ou connexion réussie : retour à la page d'origine.
  if (userInfo) return <Navigate to={redirect} replace />;

  const onSubmit = async (event) => {
    const ok = await submit(event, validate, (values) => dispatch(login(values)).unwrap());
    if (ok) toast.success("Connexion réussie");
  };

  return (
    <AuthCard
      title="Connexion"
      subtitle="Accédez à votre panier et à votre liste de souhaits."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-brand hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {sessionExpired && !serverError && (
          <p role="status" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Votre session a expiré. Reconnectez-vous pour continuer.
          </p>
        )}
        <FormAlert message={serverError} />
        <TextField label="Email" type="email" autoComplete="email" required {...field("email")} />
        <TextField label="Mot de passe" type="password" autoComplete="current-password" required {...field("password")} />
        <SubmitButton submitting={submitting} busyLabel="Connexion…" className="mt-2">
          Se connecter
        </SubmitButton>
      </form>
    </AuthCard>
  );
};

export default Login;
