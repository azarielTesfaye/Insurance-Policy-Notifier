import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import NotFound from './page/NotFound';
import CustomerAdding from './page/CustomerAdding';

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />

      <div className=''>
        <Routes>

          <Route path="/" element={<CustomerAdding />} />


          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
