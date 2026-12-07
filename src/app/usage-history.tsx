import { UsageHistoryScreen } from '../components/history/UsageHistoryScreen';
import { Redirect } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';

export default function UsageHistoryRoute() {
  const { snapshot } = useAuth();
  if (snapshot.phase !== 'signedIn' || !snapshot.account) return <Redirect href="/" />;
  if (snapshot.account.role !== 'Student') return <Redirect href="/home" />;
  return <UsageHistoryScreen key={snapshot.account.id} accountId={snapshot.account.id} />;
}

