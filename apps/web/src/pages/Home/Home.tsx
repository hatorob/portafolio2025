import './Home.scss';
import { Link } from 'react-router-dom';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { useOnView } from '../../hooks/useOnView';
import { SkeletonCardProject } from '../../components/Cards/CardProject/SkeletonCardProject';
import { useProjects } from '../../hooks/projects/useProjects';
import { useExperiences } from '../../hooks/experiences/useExperiences';
import { useBlogs } from '../../hooks/blogs/useBlogs';
import { useProfiles } from '../../hooks/profiles/useProfiles';
import { useStorageUrl } from '../../hooks/storage/useStorageUrl';
import { ProfileStore } from '../../store/ProfileStore';
const CardBlog = lazy(() =>
  import("../../components/Cards/CardBlog/CardBlog").then(module => ({ 
    default: module.CardBlog 
  }))
);
const CardExp = lazy(() =>
  import("../../components/Cards/CardExp/CardExp").then(module => ({ 
    default: module.CardExp 
  }))
);
const CardProject = lazy(() =>
  import("../../components/Cards/CardProject/CardProject").then(module => ({ 
    default: module.CardProject 
  }))
);
const Skills = lazy(() => 
  import("../../components/Skills/Skills").then( module =>({
    default: module.Skills
  }))
)
const SkeletonCardExp = lazy(() => 
  import("../../components/Cards/CardExp/SkeletonCardExp").then( module =>({
    default: module.SkeletonCardExp
  }))
)
const SkeletonBlog = lazy(() => 
  import("../../components/Cards/CardBlog/SkeletonBlog").then( module =>({
    default: module.SkeletonBlog
  }))
)


export const Home = () => {

  const sectionExperiences = useRef<HTMLDivElement | null>(null);
  const sectionProjectsProfessional = useRef<HTMLDivElement | null>(null);
  const sectionProjectsAcademic = useRef<HTMLDivElement | null>(null);
  const sectionBlogs = useRef<HTMLDivElement | null>(null);
  const { setProfile } = ProfileStore();

  const { data: perfil } = useProfiles();

  // Sin perfil cargado (base vacía) la página debe verse igual, con los textos por defecto.
  const me = perfil?.[0];
  const imageMe = useStorageUrl(me?.photo);
  const cvUrl = useStorageUrl(me?.cv);

  useEffect(() => {
    if(perfil != undefined) {
      setProfile({
        cv: cvUrl,
        mediaSocial: me?.mediaSocial ?? undefined,
      });
    }
  }, [perfil, me, cvUrl, setProfile])
  


  const { data: experiences, isLoading: isLoadingExperiences, refetch: refectExperiences } = useExperiences({
    // Por inicio y no por fin: un trabajo actual no tiene fecha de fin y la base manda los nulos al final.
    orderBy: {
      field: "dateInit",
      direction: "desc"
    }
  });

  const { data: projectsProfessional, isLoading: isLoadingProjectsProfessional, refetch: refectProjectsProfessional } = useProjects({
    filter: { type: "PROFESSIONAL", published: true },
    limit: 5,
    orderBy: {
      field: "priority",
      direction: "asc"
    }
  });
  
  const { data: projectsAcademic, isLoading: isLoadingProjectsAcademic, refetch: refectProjectsAcademic } = useProjects({
    filter: { type: "ACADEMIC", published: true },
    limit: 5,
    orderBy: {
      field: "priority",
      direction: "asc"
    }
  });

  const { data: blogs, isLoading: isLoadingBlogs, refetch: refectBlogs } = useBlogs({
    filter: { published: true },
    limit: 3,
    orderBy: {
      field: "createdAt",
      direction: "desc"
    }
  });

  
  useOnView(sectionExperiences, refectExperiences);
  useOnView(sectionBlogs, refectBlogs);
  useOnView(sectionProjectsProfessional, refectProjectsProfessional);
  useOnView(sectionProjectsAcademic, refectProjectsAcademic);



  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <div className='container-home'>
        <div className="container-me section">
          <div className='info-desc-one'>
            <p>Yo soy, 
              <br /> 
              <span className='txt-green'>
                { me?.fullName || "Alejandro Toro"}
              </span>
              <br /> 
              <span className='txt-blue'>
                { me?.role || "Desarrollador Web Full Stack e ingeniero de telecomunicaciones"}
              </span>
            </p>
          </div>
          {imageMe && <img className="img-me" src={imageMe} alt="imagen desarrollador" width={400} height={400} loading='lazy' />}
          <div className='info-desc-two'>
            <p>Apasionado por el mundo IT, con más de <span className='txt-blue'>4 años de experiencia</span> laboral entre <span className='txt-green'>ingeniero y desarrollador.</span></p>
          </div>
        </div>
        <div className="section">
          <h3>HABILIDADES <span className='txt-green'>FRONTEND</span> - <span className='txt-blue'>BACKEND</span> </h3>
          <Skills skills={me?.skills ?? []}/>
        </div>
        <div className="section" ref={sectionExperiences}>
          <h3 className='txt-green'>EXPERIENCIA LABORAL</h3>
          <div className="container-experience">
            {
              (isLoadingExperiences) 
                ? Array.from({ length: 4 }).map((_, i) => (
                    <SkeletonCardExp key={`skeleton_card_experience_${i}`} />
                  ))
                : (experiences ?? []).map((experience) => (
                    <CardExp key={`card_experience_${experience.id}`} experience={experience} />
                  ))
            }
          </div>
        </div>
        <div className="section" ref={sectionProjectsProfessional}>
          <h3 className='txt-blue'>PROYECTOS PROFESIONALES</h3>
          <div className="container-projects">
            {
              (isLoadingProjectsProfessional)
                ? Array.from({ length: 5 }).map( (_,i) => (
                    <SkeletonCardProject key={`skeleton_card_project_professional_${i}`} index={i} />
                  ))
                : (projectsProfessional ?? []).map( (project, index) => {
                return <CardProject key={`card_project_professional_${project.id}`} project={project} index={index} isHome={true}/>
              })
            }
          </div>
          <div className='btn-more'>
            <Link to="/proyectos">Ver más</Link>
          </div>
        </div>

        <div className="section" ref={sectionProjectsAcademic}>
          <h3 className='txt-green'>PROYECTOS ACADÉMICOS</h3>
          <div className="container-projects">
            {
              (isLoadingProjectsAcademic)
                ? Array.from({ length: 4 }).map( (_,i) => (
                    <SkeletonCardProject key={`skeleton_card_project_academic_${i}`} index={i} />
                  ))
                : (projectsAcademic ?? []).map( (project, index) => {
                return <CardProject key={`card_project_academic_${project.id}`} project={project} index={index} isHome={true}/>
              })
            }
          </div>
          <div className='btn-more'>
            <Link to="/proyectos">Ver más</Link>
          </div>
        </div>

        <div className="section" ref={sectionBlogs}>
          <h3>Blogs</h3>
            <div className="container-blogs">
              {
                (isLoadingBlogs)
                  ? Array.from({ length: 3}).map( (_,i) => (
                      <SkeletonBlog key={`skeleton_card_blog_${i}`} index={i} />
                    ))
                  : (blogs ?? []).map( (blog, index) => {
                      return <CardBlog key={`card_blog_${blog.id}`} blog={blog} index={index} isHome={true}/>
                    })
              }
            </div>
            <div className='btn-more'>
              <Link to="/blogs">Ver más</Link>
            </div>
        </div>
      </div>
    </Suspense>
  )
}
