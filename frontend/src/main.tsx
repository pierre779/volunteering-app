import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Route, createRoutesFromElements } from 'react-router-dom'

// Imports stylesheet & SignUp panel
import './stylesheets/sign-up.css'
import SignUp from './SignUp.tsx'
import SignIn from './SignIn.tsx'
import Dashboard from './Dashboard.tsx'
import Opportunities from './Opportunities.tsx'
import OrganizationDashboard from './OrganizationDashboard.tsx'
import Home from './Home.tsx'
import Calendar from './Calendar.tsx'

const routes = createRoutesFromElements(
  <>
    <Route path='/' element={<SignUp />} />
    <Route path='/signin' element={<SignIn />} />
    <Route element={<Home/>}>
      <Route path='/home/dashboard' element={<Dashboard />} />
      <Route path='/home/opportunities' element={<Opportunities />} />
      <Route path='/home/org-dashboard' element= {<OrganizationDashboard />} />
      <Route path='/home/calendar' element={<Calendar />} />
    </Route>
    {/* <Route path='/dashboard' element={<Dashboard />} />
    <Route path='/opportunities' element={<Opportunities />} /> */}
    <Route path='*' element={<h1>ERROR 404: PAGE NOT FOUND</h1>} />
  </>
)

const router = createBrowserRouter(routes)


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
