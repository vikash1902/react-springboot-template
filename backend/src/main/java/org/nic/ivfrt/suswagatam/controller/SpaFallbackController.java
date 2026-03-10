package org.nic.ivfrt.suswagatam.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * SPA Fallback Controller
 * Forward all non-API, non-static routes to index.html for client-side routing.
 * Spring routes specific paths first, so /api/*, /actuator/*, etc. are handled before this catch-all.
 */
@Controller
public class SpaFallbackController {

    @GetMapping({"/", "/{path:[^.]+}", "/{x:[^.]+}/{y:[^.]+}", "/{x:[^.]+}/{y:[^.]+}/{z:[^.]+}", "/{x:[^.]+}/{y:[^.]+}/{z:[^.]+}/{w:[^.]+}"})
    public String forwardSpa() {
        return "forward:/index.html";
    }

}
