
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import { Input } from '../components/common/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';

function validateDetails({ name, email }) {
  const errors = {};

  if (name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }

  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  return errors;
}

function validatePassword({ password, confirmPassword }) {
  const errors = {};

  if (password.length < 8 || password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Use at least one letter and one number';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export default function RegisterPage() {
  const { sendOTP, verifyOTP, resendOTP, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [stage, setStage] = useState('details');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [sessionToken, setSessionToken] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [sendingOTP, setSendingOTP] = useState(false);
  const [verifyingOTP, setVerifyingOTP] = useState(false);
  const [resendingOTP, setResendingOTP] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const otpRefs = useRef([]);

  const set = (key) => (e) => {
    setForm((current) => ({
      ...current,
      [key]: e.target.value,
    }));
  };

  function handleOTPChange(index, value) {
    const digit = value.replace(/\D/g, '').slice(-1);

    setOtp((current) => {
      const updated = [...current];
      updated[index] = digit;
      return updated;
    });

    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOTPKeyDown(index, e) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function handleSendOTP(e) {
    e.preventDefault();

    const next = validateDetails(form);
    setErrors(next);
    setFormError('');
    setSuccessMessage('');

    if (Object.keys(next).length) return;

    setSendingOTP(true);

    try {
      const result = await sendOTP({
        email: form.email.trim().toLowerCase(),
      });

      setSessionToken(result.sessionToken);
      setOtp(['', '', '', '', '', '']);
      setStage('otp');
      setSuccessMessage('Verification code sent to your email.');

      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      setFormError(err.userMessage || err.message || 'Unable to send OTP.');
      setErrors(err.fieldErrors || {});
    } finally {
      setSendingOTP(false);
    }
  }

  async function handleVerifyOTP(e) {
    e.preventDefault();

    const enteredOTP = otp.join('');

    if (!/^\d{6}$/.test(enteredOTP)) {
      setFormError('Please enter all 6 digits of the OTP.');
      return;
    }

    setVerifyingOTP(true);
    setFormError('');
    setSuccessMessage('');

    try {
      await verifyOTP({
        sessionToken,
        otp: enteredOTP,
      });

      setStage('verified');
      setSuccessMessage('Email verified successfully. Create your password.');
      setOtp(['', '', '', '', '', '']);
    } catch (err) {
      setFormError(err.userMessage || err.message || 'OTP verification failed.');
    } finally {
      setVerifyingOTP(false);
    }
  }

  async function handleResendOTP() {
    setResendingOTP(true);
    setFormError('');
    setSuccessMessage('');

    try {
      await resendOTP({ sessionToken });

      setOtp(['', '', '', '', '', '']);
      setSuccessMessage('A new verification code has been sent.');
      otpRefs.current[0]?.focus();
    } catch (err) {
      setFormError(err.userMessage || err.message || 'Unable to resend OTP.');
    } finally {
      setResendingOTP(false);
    }
  }

  function handleChangeEmail() {
    setStage('details');
    setSessionToken('');
    setOtp(['', '', '', '', '', '']);
    setErrors({});
    setFormError('');
    setSuccessMessage('');
  }

  async function handleCreateAccount(e) {
    e.preventDefault();

    const next = validatePassword(form);
    setErrors(next);
    setFormError('');
    setSuccessMessage('');

    if (Object.keys(next).length) return;

    setSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        sessionToken,
      });

      navigate('/login', {
        replace: true,
        state: {
          message: 'Account created successfully. Please sign in.',
        },
      });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.userMessage || err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organizing your job search in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-accent hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form
        onSubmit={
          stage === 'details'
            ? handleSendOTP
            : stage === 'otp'
              ? handleVerifyOTP
              : handleCreateAccount
        }
        className="space-y-4"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger"
          >
            {formError}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-[13px] text-success"
          >
            {successMessage}
          </div>
        )}

        <Input
          label="Name"
          autoComplete="name"
          autoFocus
          value={form.name}
          onChange={set('name')}
          error={errors.name}
          disabled={stage !== 'details'}
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          placeholder="you@example.com"
          disabled={stage !== 'details'}
        />

        {stage !== 'details' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleChangeEmail}
              className="text-sm font-medium text-accent hover:underline"
            >
              Change email
            </button>
          </div>
        )}

        {stage === 'details' && (
          <Button
            type="submit"
            loading={sendingOTP}
            className="w-full"
          >
            Send verification OTP
          </Button>
        )}

        {stage === 'otp' && (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                Enter 6-digit verification code
              </label>

              <div className="flex justify-between gap-2">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      otpRefs.current[index] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={1}
                    value={digit}
                    onChange={(e) =>
                      handleOTPChange(index, e.target.value)
                    }
                    onKeyDown={(e) =>
                      handleOTPKeyDown(index, e)
                    }
                    onPaste={(e) => e.preventDefault()}
                    aria-label={`OTP digit ${index + 1}`}
                    className="h-12 w-10 rounded-lg border border-border bg-transparent text-center text-lg font-semibold outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                ))}
              </div>
            </div>

            <Button
              type="submit"
              loading={verifyingOTP}
              className="w-full"
            >
              Verify OTP
            </Button>

            <button
              type="button"
              disabled={resendingOTP}
              onClick={handleResendOTP}
              className="w-full text-center text-sm font-medium text-accent hover:underline disabled:opacity-50"
            >
              {resendingOTP ? 'Sending...' : 'Resend OTP'}
            </button>
          </>
        )}

        {stage === 'verified' && (
          <>
            <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
              <span className="font-medium">Email verified</span>
              <span> — Your email address is confirmed.</span>
            </div>

            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              hint="8–72 characters, with at least one letter and one number."
            />

            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              error={errors.confirmPassword}
            />

            <Button
              type="submit"
              loading={submitting}
              className="w-full"
            >
              Create account
            </Button>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
