import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import LibraryLayout from './components/library/LibraryLayout'
import BookDetail from './pages/BookDetail'
import CategoryBooks from './pages/CategoryBooks'
import Home from './pages/Home'
import Library from './pages/Library'
import ListDetail from './pages/ListDetail'
import Login from './pages/Login'
import MyBooks from './pages/MyBooks'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import SearchResults from './pages/SearchResults'

const MyLibrary = lazy(() => import('./pages/MyLibrary'))

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<ProtectedRoute />}>
        <Route
          path="/my-library"
          element={
            <Suspense fallback={<div className="h-dvh bg-foreground" />}>
              <MyLibrary />
            </Suspense>
          }
        />
      </Route>

      <Route element={<LibraryLayout />}>
        <Route path="/library" element={<Library />} />
        <Route path="/library/search" element={<SearchResults />} />
        <Route path="/library/category/:name" element={<CategoryBooks />} />
        <Route path="/books/:externalId" element={<BookDetail />} />
      </Route>

      <Route element={<Layout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/my-books" element={<MyBooks />} />
          <Route path="/my-books/:id" element={<ListDetail />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
