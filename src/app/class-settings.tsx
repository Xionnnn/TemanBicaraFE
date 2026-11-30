import { Redirect } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';
import { StudentClassSettingsScreen } from '../components/classes/StudentClassSettingsScreen';

export default function ClassSettingsRoute() {
  const { snapshot } = useAuth();
  if (snapshot.phase !== 'signedIn' || !snapshot.account) return <Redirect href="/" />;
  if (snapshot.account.role !== 'Student') return <Redirect href="/home" />;
  return <StudentClassSettingsScreen key={snapshot.account.id} accountId={snapshot.account.id} />;
}

