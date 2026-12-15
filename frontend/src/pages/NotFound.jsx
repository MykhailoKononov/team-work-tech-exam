import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../components/ui'

export default function NotFound() {
  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you’re looking for doesn’t exist or was moved."
        action={
          <Link to="/" className="btn btn--secondary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to dashboard
          </Link>
        }
      />
    </div>
  )
}
