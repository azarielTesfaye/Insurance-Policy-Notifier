import { FiCopy } from "react-icons/fi";

const TestCredentials = () => {
    const testUsers = [
        { role: "Admin", phone: "admin@platform.com", password: "password123" },
        { role: "Comapany", phone: "nahomhabtam@gmail.com", password: "111111" },


    ];

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
    };

    return (
        <div className="mx-auto p-3 bg-gray-900 rounded-xl shadow-md">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-white">Test Credentials</h2>
                <p className="text-gray-200">For development and testing purposes only</p>
            </div>

            <div className="overflow-hidden border border-gray-700 rounded-lg">
                <table className="min-w-full divide-y divide-gray-600">
                    <thead className="bg-gray-800">
                        <tr>
                            <th className="px-6 py-3 text-left text-sm  text-gray-200 uppercase tracking-wider">
                                Role
                            </th>
                            <th className="px-6 py-3 text-left text-sm  text-gray-200 uppercase tracking-wider">
                                Email
                            </th>
                            <th className="px-6 py-3 text-left text-sm  text-gray-200 uppercase tracking-wider">
                                Password
                            </th>
                            <th className="px-6 py-3 text-left text-sm  text-gray-200 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-gray-900 divide-y divide-gray-500">
                        {testUsers.map((user, index) => (
                            <tr key={index} className="hover:bg-gray-700 transition-colors">
                                <td className="py-4 whitespace-nowrap text-start px-5 text-lg  text-white">
                                    {user.role}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-lg text-gray-200">
                                    {user.phone}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-lg text-gray-200 font-mono">
                                    {user.password}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-200">
                                    <button
                                        onClick={() => copyToClipboard(`${user.phone}`)}
                                        className="flex items-center gap-1 text-yellow-500 hover:text-yellow-600 transition-colors"
                                    >
                                        <FiCopy className="inline" /> Copy
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>


        </div>
    );
};

export default TestCredentials;