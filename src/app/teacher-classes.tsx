import { Redirect } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';
import { TeacherClassesScreen } from '../components/classes/TeacherClassesScreen';

export default function TeacherClassesRoute() {
  const { snapshot } = useAuth();
  if (snapshot.phase !== 'signedIn' || !snapshot.account) return <Redirect href="/" />;
  if (snapshot.account.role !== 'Teacher') return <Redirect href="/home" />;
  return <TeacherClassesScreen key={snapshot.account.id} accountId={snapshot.account.id} />;
}

