import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './stylesheets/sign-up.css' // Imports stylesheet & SignUp panel
import SignUp from './pages/SignUp.tsx'
import SignIn from './pages/SignIn.tsx'


const router = createBrowserRouter([
{path:"/", element:<SignUp />},
{path:"/signin", element:<SignIn />},
{path:"/dashboard", element: <p>Dashboard Placeholder</p>},
{path:"*", element:<h1>ERROR 404: PAGE NOT FOUND</h1>},
])


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
