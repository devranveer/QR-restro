
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'

import useAuth from '../../hooks/useAuth'
import styles from './Login.module.css'

function Login() {
    // Access login functionality and authentication status.
    const {
        login,
        loading: authLoading,
        isAuthenticated,
    } = useAuth()

    // Used to redirect users after successful login.
    const navigate = useNavigate()
    const location = useLocation()

    // Form input states.
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    // Controls password visibility.
    const [showPassword, setShowPassword] = useState(false)

    // Tracks login request and error states.
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState('')

    // If admin is already logged in, redirect to dashboard.
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            navigate('/admin', { replace: true })
        }
    }, [authLoading, isAuthenticated, navigate])

    // Handles login form submission.
    async function handleSubmit(event) {
        event.preventDefault()

        setError('')
        setIsSubmitting(true)

        try {
            // Send credentials to FastAPI through AuthContext.
            await login(email, password)

            // Return to the originally requested page, or dashboard.
            const destination = location.state?.from?.pathname || '/admin'

            navigate(destination, { replace: true })
        } catch (err) {
            // Display the error message returned by the backend.
            const message =
                err.response?.data?.detail ||
                'Unable to login. Please try again.'

            setError(message)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <main className={styles.loginPage}>

            {/* Left branding section */}
            <section className={styles.brandPanel}>
                <div className={styles.brandName}>QR-restro</div>

                <div className={styles.brandMessage}>
                    <h1>
                        Your restaurant,
                        <br />
                        beautifully managed.
                    </h1>

                    <p>
                        Everything your restaurant needs, in one place.
                    </p>
                </div>

                <div className={styles.brandFooter}>
                    Restaurant Management Platform
                </div>
            </section>

            {/* Right login form section */}
            <section className={styles.formPanel}>
                <form
                    className={styles.loginForm}
                    onSubmit={handleSubmit}
                >
                    <h2>Welcome back</h2>

                    <p className={styles.subtitle}>
                        Sign in to your admin account.
                    </p>

                    {/* Email field */}
                    <div className={styles.field}>
                        <label htmlFor="email">Email</label>

                        <input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>

                    {/* Password field with visibility toggle */}
                    <div className={styles.field}>
                        <label htmlFor="password">Password</label>

                        <div className={styles.passwordWrapper}>
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete="current-password"
                                required
                            />

                            {/* Toggle password visibility */}
                            <button
                                type="button"
                                className={styles.showPassword}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword ? 'Hide password' : 'Show password'
                                }
                            >
                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Backend authentication error */}
                    {error && (
                        <p role="alert" style={{ color: '#c0392b', marginBottom: '16px' }}>
                            {error}
                        </p>
                    )}

                    {/* Submit login request */}
                    <button
                        type="submit"
                        className={styles.signInButton}
                        disabled={isSubmitting || authLoading}
                    >
                        {isSubmitting ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>
            </section>
        </main>
    )
}

export default Login
