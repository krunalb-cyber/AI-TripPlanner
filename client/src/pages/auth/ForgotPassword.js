
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaRoute, FaEnvelope, FaLock, FaKey, FaArrowLeft, FaEye, FaEyeSlash } from "react-icons/fa";
import { authAPI, handleApiError } from "../../services/api";
import { Button, Input, Card } from "../../components/ui";

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.forgotPassword({
        email: email.trim(),
      });

      setMessage(response.data.message || "OTP sent successfully. Please check your email.");
      setStep(2);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.verifyResetOTP({
        email: email.trim(),
        otp,
      });

      setMessage(response.data.message || "OTP verified successfully.");
      setStep(3);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!/[A-Z]/.test(newPassword) ||
        !/[a-z]/.test(newPassword) ||
        !/[0-9]/.test(newPassword) ||
        !/[^A-Za-z0-9]/.test(newPassword)) {
      setError("Password must include uppercase, lowercase, number and special character.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.resetPassword({
        email: email.trim(),
        otp,
        newPassword,
      });

      setMessage(response.data.message || "Password reset successfully.");

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch (err) {
      setError(handleApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    if (step === 1) {
      return (
        <form onSubmit={handleSendOTP} className="space-y-5">
          <div>
            <Input
              name="email"
              type="email"
              label="Email Address"
              placeholder="Enter your registered email"
              icon={FaEnvelope}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full min-h-[48px] bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600"
            loading={loading}
            disabled={loading}
          >
            {loading ? "Sending OTP..." : "Send OTP"}
          </Button>
        </form>
      );
    }

    if (step === 2) {
      return (
        <form onSubmit={handleVerifyOTP} className="space-y-5">
          <div>
            <Input
              name="otp"
              type="text"
              label="6-Digit OTP"
              placeholder="Enter OTP received on email"
              icon={FaKey}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full min-h-[48px] bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600"
            loading={loading}
            disabled={loading || otp.length !== 6}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </Button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setOtp("");
              setError("");
              setMessage("");
            }}
            className="w-full text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Change email address
          </button>
        </form>
      );
    }

    return (
      <form onSubmit={handleResetPassword} className="space-y-5">
        <div>
          <Input
            name="newPassword"
            type={showPassword ? "text" : "password"}
            label="New Password"
            placeholder="Enter new password"
            icon={FaLock}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-gray-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            }
          />
        </div>

        <div>
          <Input
            name="confirmPassword"
            type="password"
            label="Confirm New Password"
            placeholder="Re-enter new password"
            icon={FaLock}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400">
          Password must have at least 8 characters, uppercase, lowercase,
          number and special character.
        </p>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full min-h-[48px] bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600"
          loading={loading}
          disabled={loading}
        >
          {loading ? "Resetting Password..." : "Reset Password"}
        </Button>
      </form>
    );
  };

  const titles = {
    1: "Forgot Password?",
    2: "Verify OTP",
    3: "Create New Password",
  };

  const descriptions = {
    1: "Enter your registered email address. We will send you a 6-digit OTP.",
    2: `We have sent an OTP to ${email}. Enter it below.`,
    3: "Your OTP is verified. Create a strong new password.",
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-950/50 dark:to-gray-900 flex items-center justify-center py-8 px-3 sm:px-6 relative">
      <div className="max-w-md w-full relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center mb-6">
            <div className="inline-flex bg-white dark:bg-gray-800 p-3 rounded-xl shadow-lg mb-3">
              <FaRoute className="h-8 w-8 text-blue-600" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              AI Trip Planner
            </h2>
          </div>

          <Card className="p-5 md:p-8 shadow-xl border border-gray-200/50 dark:border-gray-700/50 bg-white/95 dark:bg-gray-800/95 rounded-2xl">
            <div className="text-center mb-6">
              <div className="flex justify-center gap-2 mb-5">
                {[1, 2, 3].map((number) => (
                  <div
                    key={number}
                    className={`h-2 flex-1 rounded-full ${
                      step >= number
                        ? "bg-blue-600"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  />
                ))}
              </div>

              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {titles[step]}
              </h1>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                {descriptions[step]}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            {message && (
              <div className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm">
                {message}
              </div>
            )}

            {renderStep()}

            <div className="text-center mt-6">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <FaArrowLeft />
                Back to Login
              </Link>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPassword;
