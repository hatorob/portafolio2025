import { createBrowserRouter } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";
import { Home } from "../pages/Home/Home";
import { Projects } from "../pages/Projects/Projects";
import { Blogs } from "../pages/Blogs/Blogs";
import { Project } from "../pages/Projects/Project";
import { Blog } from "../pages/Blogs/Blog";
import { NotFound } from "../pages/NotFound/NotFound";
import { PrivateLayout } from "../layouts/PrivateLayout";
import { Login } from "../pages/Login/Login";
import { HomeAdmin } from "../admin/pages/HomeAdmin/HomeAdmin";
import { ExperiencesAdmin } from "../admin/pages/ExperiencesAdmin/ExperiencesAdmin";
import { ProjectAdmin } from "../admin/pages/ProjectsAdmin/ProjectAdmin";
import { SiteAdmin } from "../admin/pages/SiteAdmin/SiteAdmin";
import { SkillsAdmin } from "../admin/pages/SkillsAdmin/SkillsAdmin";
import { BlogsAdmin } from "../admin/pages/BlogsAdmin/BlogsAdmin";
import ProfileAdmin from "../admin/pages/ProfileAdmin/ProfileAdmin";


// La galería de componentes solo existe en desarrollo: en producción la ruta no se registra y Vite descarta el código.
const rutasDesarrollo = import.meta.env.DEV
    ? [{ path: "/__sistema", lazy: async () => ({ Component: (await import("../pages/Sistema/Sistema")).Sistema }) }]
    : [];

export const router = createBrowserRouter([
    ...rutasDesarrollo,
    {
        path: "/login",
        element: <Login />
    },
    {
        element: <PublicLayout />,
        children: [
            {
                path: "/", 
                element: <Home />
            },
            {
                path: "/proyectos", 
                element: <Projects />
            },
            {
                path: "/proyectos/:slug", 
                element: <Project />
            },
            {
                path: "/blogs", 
                element: <Blogs />
            },
            {
                path: "/blogs/:slug", 
                element: <Blog />
            },
            {
                path: "*",
                element: <NotFound />
            },
        ]
    },
    {
        element: <PrivateLayout />,
        children: [
            {
                path: "/admin", 
                element: <HomeAdmin />
            },
            {
                path: "/admin/sitio",
                element: <SiteAdmin />
            },
            {
                path: "/admin/habilidades",
                element: <SkillsAdmin />
            },
            {
                path: "/admin/perfil", 
                element: <ProfileAdmin />
            },
            {
                path:"/admin/experiencia",
                element: <ExperiencesAdmin />
            },
            {
                path:"/admin/proyectos",
                element: <ProjectAdmin />
            },
            {
                path:"/admin/blogs",
                element: <BlogsAdmin />
            },
        ]
    }
]);