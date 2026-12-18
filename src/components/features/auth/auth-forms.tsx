"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFieldError } from "@/i18n/use-field-error";
import { signIn, signUp } from "@/lib/auth-client";
import { signInSchema, signUpSchema } from "@/lib/validations";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const t = useTranslations("auth");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} className="pe-9" {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 end-0 flex w-9 items-center justify-center text-muted-foreground hover:text-foreground"
        aria-label={visible ? t("hidePassword") : t("showPassword")}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

type SignInValues = z.infer<typeof signInSchema>;

export function SignInForm({ demo }: { demo?: { email: string; password: string } }) {
  const t = useTranslations("auth");
  const fieldError = useFieldError();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: SignInValues) =>
    startTransition(async () => {
      setError(null);
      const { error } = await signIn.email({ email: values.email, password: values.password });
      if (error) {
        setError(
          error.status === 429
            ? t("tooManyAttempts")
            : error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD"
              ? t("wrongCredentials")
              : t("signInFailed"),
        );
        return;
      }
      router.push(safeNext(searchParams.get("next")));
      router.refresh();
    });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={!!form.formState.errors.email}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            dir="ltr"
            {...form.register("email")}
          />
          <FieldError errors={[fieldError(form.formState.errors.email)]} />
        </Field>
        <Field data-invalid={!!form.formState.errors.password}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            {...form.register("password")}
          />
          <FieldError errors={[fieldError(form.formState.errors.password)]} />
        </Field>
      </FieldGroup>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      <div className="space-y-2">
        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          {t("signInTitle")}
        </Button>
        {demo ? (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            size="lg"
            disabled={pending}
            onClick={() => {
              form.setValue("email", demo.email);
              form.setValue("password", demo.password);
              void form.handleSubmit(onSubmit)();
            }}
          >
            {t("demo")}
          </Button>
        ) : null}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {t("newHere")}{" "}
        <Link href="/sign-up" className="font-medium text-primary hover:underline">
          {t("createAccountLink")}
        </Link>
      </p>
    </form>
  );
}

type SignUpValues = z.infer<typeof signUpSchema>;

export function SignUpForm() {
  const t = useTranslations("auth");
  const fieldError = useFieldError();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = (values: SignUpValues) =>
    startTransition(async () => {
      setError(null);
      const { error } = await signUp.email(values);
      if (error) {
        setError(
          error.status === 429
            ? t("tooManyAttempts")
            : error.code === "USER_ALREADY_EXISTS" || error.status === 422
              ? t("emailTaken")
              : t("signUpFailed"),
        );
        return;
      }
      toast.success(t("welcome"));
      router.push("/dashboard");
      router.refresh();
    });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={!!form.formState.errors.name}>
          <FieldLabel htmlFor="name">{t("fullName")}</FieldLabel>
          <Input
            id="name"
            autoComplete="name"
            placeholder={t("namePlaceholder")}
            {...form.register("name")}
          />
          <FieldError errors={[fieldError(form.formState.errors.name)]} />
        </Field>
        <Field data-invalid={!!form.formState.errors.email}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            dir="ltr"
            {...form.register("email")}
          />
          <FieldError errors={[fieldError(form.formState.errors.email)]} />
        </Field>
        <Field data-invalid={!!form.formState.errors.password}>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            {...form.register("password")}
          />
          <FieldError errors={[fieldError(form.formState.errors.password)]} />
        </Field>
      </FieldGroup>
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        {t("createAccount")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          {t("signInTitle")}
        </Link>
      </p>
    </form>
  );
}
