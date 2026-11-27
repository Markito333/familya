import { Redirect } from 'expo-router';

import { useAuth } from '@/providers/auth-provider';

export default function IndexScreen() {
  const { user } = useAuth();

  return <Redirect href={user ? '/inicio' : '/login'} />;
}
