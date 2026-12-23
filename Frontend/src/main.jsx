import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from './Layout.jsx'
import Home from './Home/Home.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'

const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const AdminDashboard = lazy(() => import('./pages/Admin.jsx'))
const ProductView = lazy(() => import('./Home/ProductView.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgetPassword.jsx'))
const Checkout = lazy(() => import('./pages/Checkout.jsx'))
const OrderDetail = lazy(() => import('./pages/OrderDetails.jsx'))
const Products = lazy(() => import('./pages/Products.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'))
const AccountDeletion = lazy(() => import('./pages/AccountDeletion.jsx'))

const PageLoader = (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-7 h-7 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" aria-label="Loading page" />
  </div>
)

const withSuspense = (element) => (
  <Suspense fallback={PageLoader}>{element}</Suspense>
)

const router = createBrowserRouter([
    {
      path:"/",
      element:<Layout/>,
      children: [
        {index:true , element:<Home/>},
        {path:"/login" , element: withSuspense(<Login/>)},
        {path:"/register", element: withSuspense(<Register/>)},
        {path:"/profile", element: withSuspense(<Profile/>)},
        {path:"cart" , element: withSuspense(<Cart/>)},
        {path:"/admin", element: withSuspense(<AdminDashboard/>)},
        {path:"/products/:id" , element: withSuspense(<ProductView/>)},
        {path:"/forgotpassword", element: withSuspense(<ForgotPassword/>)},
        {path:"/checkout" , element: withSuspense(<Checkout/>)},
        {path:"/orders/:id", element: withSuspense(<OrderDetail/>)},
        {path:"/products", element: withSuspense(<Products/>)},
        {path:"/terms", element: withSuspense(<Terms/>)},
        {path:"/privacy", element: withSuspense(<PrivacyPolicy/>)},
        {path:"/privacy-policy", element: withSuspense(<PrivacyPolicy/>)},
        {path:"/delete-account", element: withSuspense(<AccountDeletion/>)},
        {path:"/account-deletion", element: withSuspense(<AccountDeletion/>)}
      ]
    }
  ])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <CartProvider>
        <RouterProvider router={router}/>
      </CartProvider>
    </AuthProvider>
  </StrictMode>,
)
