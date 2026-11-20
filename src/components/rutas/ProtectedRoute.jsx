import GuardaRuta from './GuardaRuta'

/** Requiere sesión iniciada. */
export default function ProtectedRoute({ children }) {
  return <GuardaRuta>{children}</GuardaRuta>
}
