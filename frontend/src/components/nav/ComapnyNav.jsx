import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    FaSignOutAlt, FaBars, FaTimes, FaHotel,
    FaMoneyBillWave, FaFileInvoiceDollar, FaCheckCircle, FaStore, FaPlusSquare, FaClipboardList,
    FaUsers,
    FaDatabase
} from 'react-icons/fa';
import axios from 'axios';
import useCart from '../../zustand/useCart';

const CompanyNav = () => {
    const [isOpen, setIsOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, setUser } = useCart();

    const toggleNav = () => setIsOpen(!isOpen);
    const closeNav = () => setIsOpen(false);

    const ExpenseManagement = [
        { name: 'Dashboard', icon: <FaDatabase />, link: '/company' },
        { name: 'Employee', icon: <FaUsers />, link: '/company/employees/list' },
        // { name: 'Create Employee', icon: <FaUsers />, link: '/company/employees' },

        { name: 'Company Theme', icon: <FaFileInvoiceDollar />, link: '/company/branding' },
    ];

    const handleLogout = async () => {
        await axios.post(`/api/auth/logout`);
        setUser(null);
        navigate('/');
    };

    const renderNavItems = (items) => (
        <ul className="flex-1 space-y-1">
            {items.map((item) => {
                const isActive = location.pathname === item.link;
                return (
                    <li key={item.name}>
                        <Link
                            to={item.link}
                            className={`
                                flex items-center p-3 transition-all duration-300 rounded-lg
                                ${isActive
                                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                                }
                            `}
                            onClick={closeNav}
                        >
                            <span className={`text-lg ${isActive ? 'text-white' : 'text-purple-400'}`}>
                                {item.icon}
                            </span>
                            <span className="ml-4 font-medium">{item.name}</span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div className="md:min-h-screen md:fixed">
            {/* Mobile Header */}
            <div className="lg:hidden h-16 flex items-center bg-gray-900 w-full justify-between px-6 fixed top-0 left-0 shadow-xl z-[9999] border-b border-gray-800">
                <button
                    onClick={toggleNav}
                    className="text-purple-400 focus:outline-none p-2 rounded-lg hover:bg-gray-800 transition-colors duration-300"
                >
                    <FaBars className="text-xl" />
                </button>

                <div className="flex items-center space-x-2">
                    <FaHotel className="text-xl text-purple-400" />
                    <span className="text-purple-400 text-lg font-bold">Comapny {user?.role}</span>
                </div>

                <div className='flex items-center gap-2'>
                    <img
                        className='rounded-full h-8 w-8 shadow-sm border-2 border-purple-500 object-cover'
                        src={user?.image}
                        alt="User"
                    />
                </div>
            </div>

            {/* Sidebar */}
            <div className={`
                font-sans flex flex-col bg-gray-900 border-r border-gray-800
                ${isOpen ? 'w-64' : 'w-0 lg:w-64'} 
                h-screen fixed z-50 transition-all duration-300 ease-in-out
            `}>
                <div className={`pt-4 px-4 h-full flex flex-col ${isOpen ? 'flex' : 'hidden lg:flex'}`}>
                    {/* Close Button (Mobile) */}
                    <div className="lg:hidden flex justify-between items-center mb-4 px-2 py-3 border-b border-gray-800">
                        <div className='text-xl font-bold text-purple-400'>
                            Hotel <span className='text-white'>Admin</span>
                        </div>
                        <button
                            onClick={closeNav}
                            className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800"
                        >
                            <FaTimes className="text-lg" />
                        </button>
                    </div>

                    {/* Branding */}
                    <div className='text-xl pb-4 border-b border-gray-800 font-bold text-white hidden lg:block'>
                        Company  <span className='text-purple-400'>Admin</span>
                    </div>

                    {/* Navigation Items */}
                    <div className="flex-1 min-h-0 overflow-y-auto py-4">
                        <div className='mb-6'>

                            {renderNavItems(ExpenseManagement)}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="pt-4 pb-6 border-t border-gray-800">
                        <button
                            onClick={handleLogout}
                            className="flex items-center w-full p-3 text-gray-300 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
                        >
                            <FaSignOutAlt className="text-lg text-purple-400" />
                            <span className="ml-4 font-medium">Logout</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-70 z-40 lg:hidden"
                    onClick={closeNav}
                />
            )}
        </div>
    );
};

export default CompanyNav;