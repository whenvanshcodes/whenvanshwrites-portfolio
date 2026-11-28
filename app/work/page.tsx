import type { Metadata } from 'next';
import PortfolioEntry from '../../components/portfolio-entry';
export const metadata:Metadata={title:'Selected Work | Vansh Bhati',description:'Product development, business analysis, automation and data projects by Vansh Bhati.'};
export default function Work(){return <PortfolioEntry initialMode="professional"/>}
