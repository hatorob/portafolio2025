import { formatDateRange } from '../../../utils/formateDateRange';
import './CardExp.scss';
import type { Experience as ExperienceEntity } from '../../../../core/domain/entities';

type Props = {
    experience: Experience;
}

type Experience = Pick<ExperienceEntity, "id" | "dateInit" | "dateEnd" | "company" | "companyDescription" | "role" | "area" | "responsibilities" | "skills">;


export const CardExp = ({experience}: Props) => {
    return (
        <div className="container-cardExp">
            <div className="header">
                <span className='header-title'>{experience.company}</span>
                <span className='txt-blue header-date'>{formatDateRange(experience.dateInit, experience.dateEnd)}</span>
            </div>
            <p className='txt-blue'>{experience.companyDescription}</p>
            <p><span className='txt-green'>Cargo:</span> <span>{experience.role}</span> </p>
            <p><span className='txt-green'>Área:</span> <span>{experience.area}</span> </p>
            <p><span className='txt-green'>Responsabilidades:</span></p>
            <ul>
                {
                    experience.responsibilities.map( (el, index) => ( <li key={`li_responsibilities_${index}`}>{el}</li> ))
                }
            </ul>
            <p><span className='txt-green'>Habilidades:</span></p>
            <ul className='container-card-skills'>
                {
                    experience.skills.map( (el, index) => ( <li key={`li_skills_${index}`}>{el}</li> ))
                }
            </ul>
        </div>
    )
}
