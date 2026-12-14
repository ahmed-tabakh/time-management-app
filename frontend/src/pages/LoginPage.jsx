// Placeholder for LoginPage
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import LanguagePill from '../components/auth/LanguagePill';
import { useLanguage } from '../context/LanguageContext';

const STORE_ERROR_KEYS = {
  "Login failed. Please try again.": "auth.loginFailed",
  "Username or password is incorrect. Please try again.": "auth.invalidCredentials",
};

const authErrorText = (t, error) => {
  if (!error) return "";
  if (typeof error !== "string") return JSON.stringify(error);
  return STORE_ERROR_KEYS[error] ? t(STORE_ERROR_KEYS[error]) : error;
};

function LoginPage() {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(username, password);
      toast({ title: t("auth.loginSuccess"), description: t("auth.welcomeBack") });
      navigate('/dashboard');
    } catch (err) {
      const storeError = useAuthStore.getState().error;
      toast({
        variant: "destructive",
        title: t("auth.loginFailed"),
        description: authErrorText(t, storeError) || t("auth.invalidCredentials"),
      });
      console.error("Login error:", err);
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen">
      <LanguagePill />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{t("auth.loginTitle")}</CardTitle>
          <CardDescription>{t("auth.loginSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="username">{t("auth.username")}</Label>
              <Input 
                id="username" 
                type="text" 
                placeholder={t("auth.usernamePlaceholder")} 
                required 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="grid gap-2">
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
            {error && <p className="text-red-500 text-sm">{authErrorText(t, error)}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? t("auth.loggingIn") : t("auth.signIn")}
            </Button>
          </form>
          <div className="relative">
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
          {t("auth.noAccount")} <Link to="/register" className="underline">{t("auth.signUpLink")}</Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default LoginPage;
