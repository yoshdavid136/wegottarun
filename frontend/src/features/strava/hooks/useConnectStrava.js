import { useEffect, useMemo } from 'react';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useMutation } from '@tanstack/react-query';

import { APP_SCHEME, STRAVA_CLIENT_ID } from '../../../constants/config';
import { exchangeStravaCode } from '../../../services/api/stravaApi';

// Required once per app so the redirect promise resolves when the OAuth
// browser tab closes and control returns to the app.
WebBrowser.maybeCompleteAuthSession();

// Strava's mobile OAuth endpoint — distinct from /oauth/authorize (the
// browser-based web flow). This one is built for native apps: it deep-links
// straight into the installed Strava app when present, falling back to a
// browser login otherwise.
const discovery = {
  authorizationEndpoint: 'https://www.strava.com/oauth/mobile/authorize',
};

export function useConnectStrava({ onConnected } = {}) {
  // NOTE: makeRedirectUri({ scheme }) only produces a `wegottarun://...`
  // URI in a standalone app or custom dev client. Inside Expo Go it
  // substitutes an exp:// URL regardless of the scheme passed in, because
  // Expo Go is the only thing that can receive a redirect into its own
  // process — this line is correct as written for both environments, but
  // the Strava round trip will only actually complete on a dev client.
  const redirectUri = useMemo(() => AuthSession.makeRedirectUri({ scheme: APP_SCHEME }), []);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: STRAVA_CLIENT_ID,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      scopes: ['read', 'activity:read_all', 'activity:write'],
      // Strava's OAuth implementation doesn't support PKCE — our backend's
      // token exchange sends only `code`, so a code_verifier here would
      // never get used and risks an unnecessary mismatch.
      usePKCE: false,
      extraParams: { approval_prompt: 'auto' },
    },
    discovery
  );

  const exchangeMutation = useMutation({
    mutationFn: exchangeStravaCode,
    onSuccess: (data) => onConnected?.(data),
  });

  useEffect(() => {
    if (response?.type === 'success' && response.params?.code) {
      exchangeMutation.mutate(response.params.code);
    }
  }, [response]);

  const authError =
    response?.type === 'error'
      ? new Error(response.error?.message || 'Strava authorization was denied or cancelled.')
      : null;

  return {
    connect: () => promptAsync(),
    isRequestReady: Boolean(request),
    isExchanging: exchangeMutation.isPending,
    isConnected: exchangeMutation.isSuccess,
    error: authError || exchangeMutation.error,
  };
}
