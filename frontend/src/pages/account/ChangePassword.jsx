import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { change_password } from "../../store/authSlice";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useForm from "../../hooks/useForm";
import { PASSWORD_MIN, checkConfirmation, checkNewPassword } from "../../utils/validation";
import TextField from "../../components/auth/TextField";
import FormAlert from "../../components/auth/FormAlert";
import SubmitButton from "../../components/ui/SubmitButton";

const EMPTY = { oldPassword: "", newPassword: "", confirmation: "" };

const validate = ({ oldPassword, newPassword, confirmation }) => ({
  oldPassword: oldPassword ? "" : "L'ancien mot de passe est obligatoire",
  newPassword:
    checkNewPassword(newPassword) ||
    (newPassword === oldPassword ? "Le nouveau mot de passe doit être différent de l'ancien" : ""),
  confirmation: checkConfirmation(newPassword, confirmation),
});

const ChangePassword = () => {
  useDocumentTitle("Mot de passe", { noindex: true });
  const dispatch = useDispatch();
  const { field, submit, submitting, serverError, setValues } = useForm(EMPTY);

  const onSubmit = async (event) => {
    const ok = await submit(event, validate, ({ oldPassword, newPassword }) =>
      dispatch(change_password({ oldPassword, newPassword })).unwrap()
    );
    if (ok) {
      setValues(EMPTY);
      toast.success("Mot de passe modifié. Vos autres appareils ont été déconnectés.");
    }
  };

  return (
    <section aria-labelledby="titre-mdp" className="max-w-lg rounded-md border border-slate-200 bg-white p-6">
      <h2 id="titre-mdp" className="text-xl font-bold text-slate-700">
        Changer de mot de passe
      </h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">Par sécurité, vos sessions sur les autres appareils seront fermées.</p>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={serverError} />
        <TextField label="Mot de passe actuel" type="password" autoComplete="current-password" required {...field("oldPassword")} />
        <TextField
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          hint={`${PASSWORD_MIN} caractères minimum`}
          required
          {...field("newPassword")}
        />
        <TextField label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" required {...field("confirmation")} />
        <SubmitButton submitting={submitting} busyLabel="Enregistrement…" className="self-start">
          Enregistrer
        </SubmitButton>
      </form>
    </section>
  );
};

export default ChangePassword;
