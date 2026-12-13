import { useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
export { useParams } from 'react-router-dom';
export const usePathname = () => useLocation().pathname;
export function useRouter() {
  const navigate = useNavigate();
  return useMemo(() => ({ push: (to) => navigate(to), replace: (to) => navigate(to, { replace: true }), back: () => navigate(-1) }), [navigate]);
}
