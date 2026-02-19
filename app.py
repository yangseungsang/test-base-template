from flask import Flask, render_template, request

app = Flask(__name__)

def render_page(template_path, title, css_name, module_name):
    """
    Handles both full SSR and partial SPA updates.
    """
    context = {
        "page_template": template_path,
        "title": f"{title} | My App",
        "css_url": f"css/pages/{css_name}",
        "module": module_name
    }
    
    if request.headers.get('X-Requested-With') == 'fetch':
        # Return the partial template wrapped with metadata (article tag)
        return render_template("partial_base.html", **context)
    
    # Return full page with base layout
    return render_template("base.html", **context)

@app.route("/")
def index():
    return render_page("pages/home.html", "Home", "home.css", "home")

@app.route("/about")
def about():
    return render_page("pages/about.html", "About", "about.css", "about")

if __name__ == "__main__":
    app.run(debug=True)
