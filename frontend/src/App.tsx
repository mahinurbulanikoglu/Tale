import { Route, Routes } from 'react-router'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import BookDetail from './pages/BookDetail'
import CategoryBooks from './pages/CategoryBooks'
import Home from './pages/Home'
import Library from './pages/Library'
import Login from './pages/Login'
import MyBooks from './pages/MyBooks'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import SearchResults from './pages/SearchResults'

function App() {
  return (
    <Routes>
      {/* Açılış ekranı kenardan kenara olduğu için Layout'un dar kapsayıcısının dışında. */}
      <Route path="/" element={<Home />} />

      <Route element={<Layout />}>
        <Route path="/library" element={<Library />} />
        <Route path="/library/search" element={<SearchResults />} />
        <Route path="/library/category/:name" element={<CategoryBooks />} />
        <Route path="/books/:externalId" element={<BookDetail />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/my-books" element={<MyBooks />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
