export const normalizeStudentName=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function generalNotesOf(items){return (Array.isArray(items)?items:[]).find(x=>typeof x.generalNotes==='string'&&x.generalNotes.trim())?.generalNotes??''}
