// src/components/auth/GoogleSignInButton.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/ui/use-toast';
import { useLanguage } from '@/context/LanguageContext';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function GoogleSignInButton() {
  const { t } = useLanguage();
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Render nothing when Google OAuth is not configured for this environment
  if (!clientId) return null;

  const handleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential;
    if (!credential) {
      toast({
        variant: 'destructive',
        title: t('auth.googleFailed'),
        description: t('auth.googleNoCredential'),
      });
      return;
    }

    try {
      await googleLogin(credential);
      toast({ title: t('auth.googleSignedIn'), description: t('auth.googleWelcome') });
      navigate('/dashboard');
    } catch {
      toast({
        variant: 'destructive',
        title: t('auth.googleFailed'),
        description: useAuthStore.getState().error || t('auth.googleTryAgain'),
      });
    }
  };

  return (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() =>
          toast({
            variant: 'destructive',
            title: t('auth.googleFailed'),
            description: t('auth.googleCouldNot'),
          })
        }
        useOneTap={false}
      />
    </div>
  );
}

export default GoogleSignInButton;
