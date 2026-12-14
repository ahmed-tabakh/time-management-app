// Placeholder for RegisterPage
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import LanguagePill from '../components/auth/LanguagePill';
import { useLanguage } from '../context/LanguageContext';

const authErrorText = (t, error) => {
  if (!error) return "";
  if (typeof error !== "string") return JSON.stringify(error);
  return error === "Registration failed. Please try again."
    ? t("auth.registrationError")
    : error;
};

function RegisterPage() {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== password2) {
      toast({ variant: "destructive", title: t("auth.registrationFailed"), description: t("auth.passwordsMismatch") });
      return;
    }
    try {
      await register({ 
        username, 
        email, 
        password, 
        password2, 
        first_name: firstName, 
        last_name: lastName 
      });
      toast({ title: t("auth.registrationSuccess"), description: t("auth.canNowLogin") });
      navigate('/login'); // Redirect to login page after successful registration
    } catch (err) {
      // Extract specific error messages if available
      const storeError = useAuthStore.getState().error;
      let errorMessage = t("auth.registrationError");
      if (storeError && typeof storeError === 'object') {
        errorMessage = Object.entries(storeError)
          .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
          .join('\n');
      } else if (typeof storeError === 'string') {
        errorMessage =
          storeError === "Registration failed. Please try again."
            ? t("auth.registrationError")
            : storeError;
      }
      toast({ variant: "destructive", title: t("auth.registrationFailed"), description: errorMessage });
      console.error("Registration error:", err);
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen">
      <LanguagePill />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{t("auth.registerTitle")}</CardTitle>
          <CardDescription>{t("auth.registerSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="first-name">{t("auth.firstName")}</Label>
              <Input 
                id="first-name" 
                placeholder={t("auth.firstNamePlaceholder")} 
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isLoading} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="last-name">{t("auth.lastName")}</Label>
              <Input 
                id="last-name" 
                placeholder={t("auth.lastNamePlaceholder")} 
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isLoading} 
              />
            </div>
            <div className="grid gap-2 col-span-2">
              <Label htmlFor="username">{t("auth.username")}</Label>
              <Input 
                id="username" 
                placeholder={t("auth.usernamePlaceholder")} 
                required 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="grid gap-2 col-span-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder={t("auth.emailPlaceholder")} 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="grid gap-2 col-span-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="grid gap-2 col-span-2">
              <Label htmlFor="password2">{t("auth.confirmPassword")}</Label>
              <Input 
                id="password2" 
                type="password" 
                required 
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                disabled={isLoading}
              />
            </div>
            {error && <p className="text-red-500 text-sm col-span-2">{authErrorText(t, error)}</p>}
            <Button type="submit" className="w-full col-span-2" disabled={isLoading}>
              {isLoading ? t("auth.registering") : t("auth.createAccount")}
            </Button>
          </form>
          <div className="relative col-span-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">{t("auth.orContinueWith")}</span>
            </div>
          </div>
          <GoogleSignInButton />
        </CardContent>
        <CardFooter className="text-center text-sm">
          {t("auth.alreadyHaveAccount")} <Link to="/login" className="underline">{t("auth.signIn")}</Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default RegisterPage;
