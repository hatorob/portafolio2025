import "./CardProject.scss";
import { Skills } from "../../Skills/Skills";
import type { Project as ProjectEntity } from "../../../../core/domain/entities";
import { useStorageUrl } from "../../../hooks/storage/useStorageUrl";

type Props = {
    project: Project;
    index: number;
    isHome: boolean;
}

export type Project = Pick<ProjectEntity, "id" | "title" | "imageKey" | "demoUrl" | "shortDescription" | "skills">;

export const CardProject = ({project, index, isHome}: Props) => {

    const { title, imageKey, demoUrl, shortDescription, skills } = project;

    const imageUrl = useStorageUrl(imageKey);

    return (
        <div className={(isHome) ? `card-project ${index % 2 === 0 ? "left" : "right"}` : "card-project-grid"}>
            <div className="card-project-container-img">
                <a href={demoUrl ?? undefined} target="_blank">
                    {imageUrl && <img className="card-project-img" src={imageUrl} alt="imagen portada proyecto" loading='lazy' />}
                </a>
            </div>
            <div className="card-project-container-desc">
                <h4 className="txt-blue">{title}</h4>
                <p>{shortDescription}</p>
                <Skills skills={skills}/>
            </div>
        </div>
    )
}
