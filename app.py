from flask import Flask, jsonify, request
from flask_cors import CORS
import networkx as nx

app = Flask(__name__)
CORS(app)


@app.get("/")
def home():
    return jsonify({
        "message": "EigenRank API is running",
        "endpoint": "POST /analyze"
    })


@app.post("/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    users = data.get("users", [])
    connections = data.get("connections", [])

    if not isinstance(users, list) or not isinstance(connections, list):
        return jsonify({"error": "Users and connections must be lists."}), 400

    # Clean and validate user names.
    clean_users = []
    for user in users:
        if not isinstance(user, str) or not user.strip():
            return jsonify({"error": "Every user must have a non-empty name."}), 400
        name = user.strip()
        if name not in clean_users:
            clean_users.append(name)

    if len(clean_users) > 500:
        return jsonify({"error": "Please use 500 users or fewer in this demo."}), 400

    graph = nx.DiGraph()
    graph.add_nodes_from(clean_users)

    # Each connection is [follower, followed].
    for connection in connections:
        if (
            not isinstance(connection, list)
            or len(connection) != 2
            or not all(isinstance(item, str) for item in connection)
        ):
            return jsonify({
                "error": 'Each connection must look like ["Alice", "Bob"].'
            }), 400

        source, target = connection[0].strip(), connection[1].strip()
        if source not in graph or target not in graph:
            return jsonify({
                "error": f"Connection refers to an unknown user: {source} or {target}."
            }), 400

        graph.add_edge(source, target)

    if not clean_users:
        return jsonify({"ranking": [], "method": "eigenvector centrality"})

    if graph.number_of_edges() == 0:
        scores = {name: 0.0 for name in clean_users}
    else:
        try:
            scores = nx.eigenvector_centrality(
                graph,
                max_iter=2000,
                tol=1e-08,
                weight=None
            )
        except nx.PowerIterationFailedConvergence:
            return jsonify({
                "error": (
                    "The network did not converge to an eigenvector ranking. "
                    "Try adding or changing connections, or use a smaller sample network."
                )
            }), 422
        except nx.NetworkXException as error:
            return jsonify({"error": str(error)}), 422

    ranking = [
        {"name": name, "score": round(float(score), 6)}
        for name, score in sorted(
            scores.items(), key=lambda item: (-item[1], item[0].lower())
        )
    ]

    return jsonify({
        "ranking": ranking,
        "method": "eigenvector centrality",
        "users_count": len(clean_users),
        "connections_count": graph.number_of_edges()
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
