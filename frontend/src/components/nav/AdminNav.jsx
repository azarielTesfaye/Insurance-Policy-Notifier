import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    FiUsers,
    FiSettings,
    FiLogOut,
    FiMenu,
    FiHome,
    FiBriefcase,
    FiUserPlus,
    FiUser,
    FiPieChart,
    FiDollarSign,
    FiCalendar,
    FiAlertCircle,
    FiLayers,
    FiPlusCircle
} from 'react-icons/fi';
import axios from 'axios';
import useCart from '../../zustand/useCart';

const AdminNav = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, setUser } = useCart();

    const toggleNav = () => setIsOpen(!isOpen);
    const closeNav = () => setIsOpen(false);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 1024);
            if (window.innerWidth >= 1024) {
                setIsOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const adminLinks = [
        { name: 'Dashboard', icon: <FiPieChart />, link: '/admin/dashboard' },
        { name: 'Companies', icon: <FiBriefcase />, link: '/admin/companies' },
        { name: 'Add Company', icon: <FiPlusCircle />, link: '/admin/companies/create' }
    ];

    const handleLogout = async () => {
        try {
            await axios.post(`/api/auth/logout`);
            setUser(null);
            navigate('/');
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    const renderNavItems = (items) => (
        <ul className="space-y-2">
            {items.map((item) => {
                const isActive = location.pathname === item.link;
                return (
                    <li key={item.name}>
                        <Link
                            to={item.link}
                            className={`flex items-center p-3 rounded-lg transition-all duration-200
                ${isActive
                                    ? 'bg-purple-600 text-white shadow-lg'
                                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                            onClick={closeNav}
                        >
                            <span className="text-lg">{item.icon}</span>
                            <span className="ml-4 font-medium">{item.name}</span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );

    return (
        <>
            {/* Mobile Header */}
            <div className="lg:hidden h-16 flex items-center bg-gray-900 w-full justify-between px-6 fixed top-0 left-0 shadow-xl z-[9999] border-b border-gray-800">
                <button
                    onClick={toggleNav}
                    className="text-purple-400 focus:outline-none p-2 rounded-full hover:bg-gray-800 transition-colors"
                >
                    <FiMenu className="text-2xl" />
                </button>

                <div className="flex items-center space-x-2">
                    <FiLayers className="text-2xl text-purple-400" />
                    <span className="text-purple-400 text-xl font-bold">Admin Panel</span>
                </div>

                <div className='flex items-center gap-2'>
                    <img
                        className='rounded-full h-8 w-8 shadow-sm border object-cover border-gray-700'
                        src={user?.image}
                        alt="User"
                    />
                </div>
            </div>

            {/* Dark Sidebar */}
            <div className={`flex flex-col bg-gray-900 ${isOpen ? 'w-64' : 'w-0 lg:w-64'} 
        h-screen overflow-hidden transition-all duration-300 fixed border-r border-gray-800 z-50`}>
                <div className={`pt-4 px-4 h-full flex flex-col justify-between ${isOpen ? 'flex' : 'hidden lg:flex'}`}>
                    <div className="overflow-y-auto flex-1">
                        <div className='flex items-center justify-between px-3 pb-4 border-b border-gray-800'>
                            <div className='text-xl font-bold text-purple-400 flex items-center gap-2'>
                                <FiLayers className="text-2xl" />
                                <span>Admin Panel</span>
                            </div>
                        </div>

                        <div className='mt-6 px-2'>
                            {renderNavItems(adminLinks)}
                        </div>
                    </div>

                    <div className='px-3 py-4 border-t border-gray-800'>
                        <div className='flex items-center justify-between'>
                            <div className='flex items-center gap-3'>
                                <img
                                    className='rounded-full h-10 w-10 border border-gray-700 object-cover'
                                    src={user?.image}
                                    alt="User"
                                />
                                <div>
                                    <p className='text-white font-medium'>{user?.name}</p>
                                    <p className='text-xs text-gray-400'>Platform Owner</p>
                                </div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"
                                title="Logout"
                            >
                                <FiLogOut className="text-lg" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Overlay for mobile */}
            {isOpen && isMobile && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-70 z-40 lg:hidden"
                    onClick={closeNav}
                ></div>
            )}
        </>
    );
};

export default AdminNav;