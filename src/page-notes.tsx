import React from 'react';

export function AlwaysVisiblePageNotes({children}:{children:React.ReactNode}){
 return <section className="chs-page-notes-always" aria-label="הערות העמוד"><p className="chs-panel-h">הערות העמוד</p>{children}</section>;
}
