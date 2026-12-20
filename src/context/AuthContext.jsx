import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

const AuthContext = createContext(null);

const ROLE_RANK = { owner: 0, admin: 1, manager: 2 };

function friendlyAuthError(error) {
  const message = error?.message || '';
  if (/email not confirmed/i.test(message)) {
    return 'Please verify your email first — open the link we sent you, then sign in.';
  }
  if (/invalid login credentials/i.test(message)) return 'Invalid email or password.';
  return message || 'Sign-in failed. Please try again.';
}

/** Loads the staff record of the signed-in user, or null when they have no staff access. */
async function loadStaff(user) {
  if (!user) return null;
  let { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
  if (!roles || roles.length === 0) {
    // First visit after verifying an invited email: the server checks the invite list.
    await supabase.rpc('claim_admin_access');
    ({ data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id));
  }
  if (!roles || roles.length === 0) return null;
  const role = roles.map((r) => r.role).sort((a, b) => ROLE_RANK[a] - ROLE_RANK[b])[0];
  const { data: profile } = await supabase
    .from('profiles')
    .select('name, email, last_login_at, created_at')
    .eq('id', user.id)
    .maybeSingle();
  return {
    id: user.id,
    name: profile?.name || user.email?.split('@')[0] || 'Admin',
    email: profile?.email || user.email || '',
    role,
    lastLoginAt: profile?.last_login_at || null,
    createdAt: profile?.created_at || null,
  };
}

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      setAdmin(await loadStaff(data.session?.user || null));
    } catch {
      setAdmin(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setAdmin(null);
    });
    return () => sub.subscription.unsubscribe();
  }, [checkSession]);

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendlyAuthError(error));
    const staff = await loadStaff(data.user);
    if (!staff) {
      await supabase.auth.signOut();
      throw new Error('This account does not have staff access to the Power Jeans dashboard.');
    }
    await supabase.from('profiles').update({ last_login_at: new Date().toISOString() }).eq('id', staff.id);
    setAdmin(staff);
    return staff;
  }, []);

  /** First visit: choose a password; a verification link is emailed before access is granted. */
  const requestAccess = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/admin/login` },
    });
    if (error) throw new Error(error.message || 'We could not start the setup. Please try again.');
  }, []);

  const logout = useCallback(() => {
    setAdmin(null);
    supabase.auth.signOut();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        checking,
        login,
        requestAccess,
        logout,
        refreshAdmin: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
