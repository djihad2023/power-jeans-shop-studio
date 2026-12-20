// Small adapter that gives the ported storefront and admin screens the
// react-router-dom API they were written against, on top of TanStack Router.
// New code should import from @tanstack/react-router directly.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import {
  Link as TsLink,
  Outlet as TsOutlet,
  useNavigate as useTsNavigate,
  useParams as useTsParams,
  useRouterState,
} from '@tanstack/react-router';

function coerce(value) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value) && String(Number(value)) === value) return Number(value);
  return value;
}

function searchToObject(query) {
  const out = {};
  new URLSearchParams(query || '').forEach((v, k) => {
    out[k] = coerce(v);
  });
  return out;
}

/** Splits "/shop?sale=true#top" into the parts TanStack Router expects. */
export function parseTo(to) {
  const raw = String(to ?? '');
  const hashAt = raw.indexOf('#');
  const hash = hashAt >= 0 ? raw.slice(hashAt + 1) : undefined;
  const rest = hashAt >= 0 ? raw.slice(0, hashAt) : raw;
  const queryAt = rest.indexOf('?');
  const pathname = (queryAt >= 0 ? rest.slice(0, queryAt) : rest) || '/';
  const search = searchToObject(queryAt >= 0 ? rest.slice(queryAt + 1) : '');
  return { pathname, search, hash };
}

function isExternal(to) {
  return /^(https?:|mailto:|tel:)/i.test(String(to ?? ''));
}

export function Link({ to, replace, state, children, ...rest }) {
  if (isExternal(to)) {
    return (
      <a href={to} {...rest}>
        {children}
      </a>
    );
  }
  const { pathname, search, hash } = parseTo(to);
  return (
    <TsLink to={pathname} search={search} hash={hash} replace={replace} state={state} {...rest}>
      {children}
    </TsLink>
  );
}

export function NavLink({ to, end, className, children, ...rest }) {
  const current = useRouterState({ select: (s) => s.location.pathname });
  const { pathname } = parseTo(to);
  const isActive =
    current === pathname || (!end && pathname !== '/' && current.startsWith(`${pathname}/`));
  const resolvedClass = typeof className === 'function' ? className({ isActive }) : className;
  return (
    <Link to={to} className={resolvedClass} aria-current={isActive ? 'page' : undefined} {...rest}>
      {typeof children === 'function' ? children({ isActive }) : children}
    </Link>
  );
}

export function useNavigate() {
  const navigate = useTsNavigate();
  return useCallback(
    (to, options = {}) => {
      if (typeof to === 'number') {
        window.history.go(to);
        return;
      }
      const { pathname, search, hash } = parseTo(to);
      navigate({
        to: pathname,
        search,
        hash,
        replace: Boolean(options.replace),
        ...(options.state ? { state: options.state } : {}),
      });
    },
    [navigate]
  );
}

export function Navigate({ to, replace, state }) {
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    // Redirect once: `state` is a fresh object on every render.
    if (done.current) return;
    done.current = true;
    navigate(to, { replace, state });
  });
  return null;
}

export function useLocation() {
  const location = useRouterState({ select: (s) => s.location });
  return useMemo(
    () => ({
      pathname: location.pathname,
      search: location.searchStr || '',
      hash: location.hash ? `#${location.hash}` : '',
      state: location.state || null,
    }),
    [location]
  );
}

export function useParams() {
  return useTsParams({ strict: false });
}

export function useSearchParams() {
  const search = useRouterState({ select: (s) => s.location.search });
  const navigate = useTsNavigate();
  const params = useMemo(() => {
    const p = new URLSearchParams();
    Object.entries(search || {}).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      p.set(k, typeof v === 'string' ? v : JSON.stringify(v));
    });
    return p;
  }, [search]);
  const setParams = useCallback(
    (next, options = {}) => {
      const value = typeof next === 'function' ? next(params) : next;
      navigate({
        to: '.',
        search: searchToObject(new URLSearchParams(value).toString()),
        replace: Boolean(options.replace),
      });
    },
    [navigate, params]
  );
  return [params, setParams];
}

const OutletContext = createContext(null);

export function Outlet({ context = null }) {
  return (
    <OutletContext.Provider value={context}>
      <TsOutlet />
    </OutletContext.Provider>
  );
}

export function useOutletContext() {
  return useContext(OutletContext);
}
