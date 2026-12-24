import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useRef, useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { api } from './api.js';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: () =>
      api.get('/auth/me').catch((e) => {
        if (e.status === 401) return null; // nobody is signed in
        throw e;
      }),
    staleTime: Infinity,
  });

const Toasts = createContext(null);
export const useToast = () => use(Toasts);
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const show = useCallback((text, bad = false) => {
    clearTimeout(timer.current);
    setToast({ text, bad, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), 3400);
  }, []);
  return (
    <Toasts value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-7 z-50 grid place-items-center">
        {toast && (
          <p key={toast.key} className="rise flex items-center gap-2.5 rounded-full border border-line bg-sheet py-2.5 pr-5 pl-3.5 font-medium shadow-sheet">
            {toast.bad ? <CircleAlert className="size-5 text-red" /> : <CircleCheck className="size-5 text-green" />}
            {toast.text}
          </p>
        )}
      </div>
    </Toasts>
  );
}

// Save something, say so, and refresh whatever it changed.
export function useSave(fn, { done, refresh = [], onSuccess } = {}) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, input) => {
      if (done) toast(typeof done === 'function' ? done(input, data) : done);
      await Promise.all(refresh.map((key) => client.invalidateQueries({ queryKey: [key] })));
      onSuccess?.(data, input);
    },
    onError: (e) => toast(e.message, true),
  });
}
