import React, { useState } from 'react';
import { FaLock, FaUserAlt, FaHotel } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { FiArrowRight } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import useCart from '../zustand/useCart';
import axios from 'axios';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import TestCredentials from './TestingCredientials';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { setUser } = useCart();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!email || !password) {
            setError('Please fill in all fields');
            setIsLoading(false);
            return;
        }

        try {
            const response = await axios.post('/api/auth/login', {
                email,
                password
            }, {
                withCredentials: true // Important for cookie-based auth
            });

            if (response.status === 200) {
                setUser(response.data);

                // Handle different roles
                switch (response.data.role) {
                    case 'platform_owner':
                        navigate('/admin/dashboard');
                        break;
                    case 'company_admin':
                        navigate('/company');
                        break;
                    default:
                        navigate('/');
                }

                toast.success('Login successful!');
            } else {
                setError('Invalid email or password');
            }
        } catch (err) {
            const errorMessage = err.response?.data?.message ||
                err.message ||
                'An error occurred during login';
            setError(errorMessage);
            toast.error(errorMessage);
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col-reverse md:flex-row bg-gradient-to-br from-gray-800 to-gray-900">
            {/* Left Side */}
            <motion.div
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8 }}
                className="w-full md:w-1/2 flex items-center justify-center p-8 px-0 md:px-0 md:p-12 relative overflow-hidden"
            >
                <div className="absolute top-0 left-0 w-full h-full opacity-10">
                    <div className="absolute top-1/4 left-1/4 w-32 h-32 rounded-full bg-yellow-300"></div>
                    <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full bg-yellow-400"></div>
                    <div className="absolute top-1/3 right-1/3 w-24 h-24 rounded-full bg-yellow-200"></div>
                </div>

                <div className="relative w-full z-10 text-center max-w-lg">
                    <div className="flex justify-center mb-6">
                        <FaHotel className="text-5xl text-yellow-500" />
                    </div>

                    <h1 className="text-5xl font-bold text-yellow-500 mb-4">Baraton NFC card</h1>
                    <p className="text-xl text-yellow-500 mb-8">Connect with your professional network</p>
                    {/* <TestCredentials /> */}
                </div>
            </motion.div>

            {/* Right Side */}
            <motion.div
                initial={{ x: 100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="w-full md:w-1/2 pt-56 pb-56 flex items-start justify-center p-8 bg-white"
            >
                <div className="max-w-md w-full">
                    <div className="text-center mb-10">
                        <div className="flex justify-center mb-4">
                            <div className="p-4 bg-gray-800 rounded-full">
                                <FaLock className="text-2xl text-yellow-500" />
                            </div>
                        </div>
                        <h2 className="text-3xl font-bold text-gray-800">Sign In</h2>
                        <p className="text-gray-600 mt-2">Access your professional profile</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        {error && (
                            <div className="text-red-500 text-sm text-center py-2 px-4 bg-red-50 rounded-lg">
                                {error}
                            </div>
                        )}
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaUserAlt className="text-gray-400" />
                            </div>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                placeholder="Email Address"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaLock className="text-gray-400" />
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                placeholder="Password"
                                required
                                disabled={isLoading}
                            />
                        </div>
                        <div className="flex justify-end">
                            <Link
                                to="/forgot-password"
                                className="text-yellow-600 hover:text-yellow-800 text-sm font-medium"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        <motion.button
                            whileHover={!isLoading ? { scale: 1.02 } : {}}
                            whileTap={!isLoading ? { scale: 0.98 } : {}}
                            type="submit"
                            disabled={isLoading}
                            className={`w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-lg font-medium text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 transition-all ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                            {isLoading ? (
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <>
                                    Sign In <FiArrowRight className="ml-2" />
                                </>
                            )}
                        </motion.button>

                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default LoginPage;