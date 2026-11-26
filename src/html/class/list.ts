/**
 * HTML Views First for API.
 *
 * @copyright 2026-present Inrae
 * @author mario.adam@inrae.fr
 *
 */

import { _FILTER, EConstant } from "../../constant";
import { dataBase } from "../../db/base";
import { CoreHtmlView } from "./core";

export class List extends CoreHtmlView {
    constructor(name: String, resetFilter: boolean, excel?: boolean) {
        super();		
        this.createIndexHtmlString(name, resetFilter, excel);
    }
    
    createIndexHtmlString(name: String, resetFilter: boolean, excel?: boolean) {
		const listCols:any = [];
		const src = dataBase[name as keyof object];		
		Object.keys(src.columns).filter((e: any) => src.columns[e].list === true || src.columns[e].infos).forEach(e => {
			listCols.push(this.createCol(src.columns[e], e));
		});		
        this._HTMLResult =`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestion des ${name}s</title>
    <link rel="stylesheet" href="/css/bootstrap.css">
    <link rel="stylesheet" href="/css/icons.css">
    <link rel="stylesheet" href="/css/context-menu.css">
    ${excel ? `<link rel="stylesheet" href="/css/import.css">` : ''}
    <link rel="stylesheet" href="/css/modal.css">
    <link rel="stylesheet" href="/css/splitter.css">
    <link rel="stylesheet" href="/css/menu.css">
    <link rel="stylesheet" href="/css/infos.css">
</head>

<body>
	<header id="splitter-nav-site" class="splitter-nav-site"></header>
    <main class="main-view">
        <div class="splitter-nav-view" id="left-pane"></div>
        <div class="v-drag" id="separator"></div>
        <div class="content" id="right-pane">
			<div class="card">
				<div class="card-header row">
					<div class="col-12">
						<div class="input-group">
							<span class="input-group-text" id="infos"></span>
							<a class="btn btn-warning" id="raz">RAZ</a>
							<span class="input-group-text" id="nameType">${name}</span>
							${src.create === true ? ` <button class="btn btn-primary icon_plus btn-sm" id="ajouter" href="/${src.singular}-add.html"></button> ` : ''}
                            ${ excel ? `
							<span class="input-group-text"></span>
							<div class="btn btn-success field" id="blockImporter">
                            	<input type="file" name="file" id="fileone" class="inputfile inputfile-1" accept=".xls,.xlsx"
                                data-multiple-caption="{count} files selected" multiple />
                            	<label id="fileonelabel" for="fileone" class="icon_bottom"> Importer excel</label>
							</div>` :''}
							<span class="input-group-text" id="globalSearchIcon">🔎 Cherche</span>
							<input id="globalSearch" type="text" class="form-control" placeholder="Recherche dans tous les champs">
							${name === "echantillons" ? '<button class="btn btn-success icon_up btn-sm" id="exportExcel"> Excel</button>' : ''}
						</div>
					</div>
				</div>
				<div class="table-responsive">
					<form id="actionForm" class="formData" enctype="multipart/form-data" method="POST">
						<table id="jsonTable" class="table table-striped table-hover">
						<thead></thead>
						<tbody></tbody>
						<tfoot></tfoot>
						</table>
					</form>
				</div>
				<div class="card-footer row">
					<div class="col-1">
						<span class="input-group-text">Par page</span>
					</div>
					<div class="col-1">
						<div class="input-group">
							<select id="perPageSelect" class="form-control">
								<option selected>25</option>
								<option >50</option>
								<option>100</option>
								<option>250</option>
								<option>500</option>
							</select>
						</div>
					</div>				
					<div class="col-10">
						<nav>
							<ul id="pagination" class="pagination justify-content-end"></ul>
						</nav>
					</div>
				</div>
			</div>
        </div>
		
		<div class="context-menu">
			<ul id="contextMenu" class="context-menu-options">
			</ul>
		</div>

	<div id="modal"></div>  
    </main>
</body> 
<script src="/js/api.js"></script>
// global values
<script>const resetFilter = ${resetFilter}; const structure = ${JSON.stringify(listCols)};</script>
<script src="/js/configuration.js"></script>
<script src="/js/constants.js"></script>
<script src="/js/all.js"></script>
<script src="/js/common/modal.js"></script>
<script src="/js/common/splitter.js"></script>
<script src="/js/common/menu.js"></script>  
<script src="/js/dataTables.js"></script>
<script src="/js/${name}/list.js"></script>  
<script src="/js/form.js"></script>

${excel ? `<script src="/js/libs/xlsx.full.min.js"></script>` : ''}
</html>
`.split(EConstant.newline)
            .map((e: string) => e.trim())
            .filter((e) => e.trim() != "");     
    }

    toString() {
        return super.toString();
    }
}
