import type { Metadata } from 'next';
import PortfolioEntry from '../../components/portfolio-entry';
export const metadata:Metadata={title:'The Curious Operator’s Village | Vansh Bhati',description:'Explore a little illustrated village of writing, photography, music and experiments.'};
export default function Village(){return <PortfolioEntry initialMode="fun"/>}
