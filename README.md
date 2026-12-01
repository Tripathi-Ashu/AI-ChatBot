# Scout Docs Assistant

## Local development

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Liferay Client Extension

This project is configured as a Liferay Custom Element Client Extension named
`scout-docs-assistant`. Build it with `npm run build`, then place the project in
a compatible Liferay Workspace's `client-extensions` directory. From the
workspace root, deploy it with `gradlew.bat deploy` on Windows.

Add the `scout-docs-assistant` custom element to a Liferay page. Its styles are
loaded into Shadow DOM so host-page CSS does not change the widget's appearance.
