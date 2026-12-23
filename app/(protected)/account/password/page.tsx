import { PasswordForm } from "@/components/auth/password-form";

export default function SetPasswordPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
        Secure your account
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
        Choose your password
      </h1>
      <p className="mt-2 max-w-xl leading-7 text-[#69746d]">
        Set a password for your Herald AI account. Use at least 10 characters.
      </p>
      <PasswordForm />
    </div>
  );
}
