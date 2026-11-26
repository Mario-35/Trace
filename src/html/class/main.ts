/**
 * HTML Views First for API.
 *
 * @copyright 2026-present Inrae
 * @author mario.adam@inrae.fr
 *
 */

import { EConstant } from "../../constant";
import { CoreHtmlView } from "./core";
import fs from "fs";
import path from "path";

/**
 * Query Class for HTML View
 */

export class Index extends CoreHtmlView {
    constructor() {
        super();
        this.createIndexHtmlString();
    }
    
    createIndexHtmlString() {
        const { birthtime } = fs.statSync(".main.js"); 
    }

    toString() {
        return super.toString();
    }
}
